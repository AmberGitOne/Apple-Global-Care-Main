import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrescriptionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePrescriptionDto } from './dto/create-prescription.dto';
import { QueryPrescriptionsDto } from './dto/query-prescriptions.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `RX-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

const RX_INCLUDE = {
  checks: { orderBy: { position: 'asc' as const } },
  queries: true,
  case: { select: { id: true, code: true, patientName: true } },
};

@Injectable()
export class PrescriptionsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreatePrescriptionDto) {
    return this.prisma.prescription.create({
      data: { ...dto, code: genCode() },
      include: RX_INCLUDE,
    });
  }

  findAll(query: QueryPrescriptionsDto) {
    const where: Prisma.PrescriptionWhereInput = {
      status: query.status as PrescriptionStatus | undefined,
      slaBreached: query.slaOnly ? true : undefined,
    };
    return this.prisma.prescription.findMany({
      where,
      include: RX_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const rx = await this.prisma.prescription.findUnique({ where: { id }, include: RX_INCLUDE });
    if (!rx) throw new NotFoundException(`Prescription ${id} not found`);
    return rx;
  }

  /** Pharmacist releases / rejects a prescription (mirrors renderRx() actions). */
  async setStatus(id: string, status: PrescriptionStatus) {
    await this.findOne(id);
    return this.prisma.prescription.update({
      where: { id },
      data: { status },
      include: RX_INCLUDE,
    });
  }

  async addCheck(id: string, label: string, detail: string | undefined, passed: boolean) {
    await this.findOne(id);
    const position = await this.prisma.prescriptionCheck.count({ where: { prescriptionId: id } });
    await this.prisma.prescriptionCheck.create({
      data: { prescriptionId: id, label, detail, passed, position },
    });
    return this.findOne(id);
  }

  async askQuery(id: string, question: string) {
    await this.findOne(id);
    await this.prisma.prescriptionQuery.create({
      data: { prescriptionId: id, question, sentAt: new Date().toISOString() },
    });
    return this.findOne(id);
  }

  async answerQuery(id: string, queryId: string, answer: string) {
    await this.findOne(id);
    await this.prisma.prescriptionQuery.update({
      where: { id: queryId },
      data: { answer, state: 'ANSWERED' },
    });
    return this.findOne(id);
  }
}
