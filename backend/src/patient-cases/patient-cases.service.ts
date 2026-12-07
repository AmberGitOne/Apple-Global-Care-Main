import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePatientCaseDto } from './dto/create-patient-case.dto';
import { UpdatePatientCaseDto } from './dto/update-patient-case.dto';
import { AddTimelineEntryDto } from './dto/add-timeline-entry.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `CA-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

const CASE_INCLUDE = {
  manager: { select: { id: true, name: true, initials: true } },
  timeline: { orderBy: { occurredAt: 'desc' as const } },
};

@Injectable()
export class PatientCasesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreatePatientCaseDto) {
    return this.prisma.patientCase.create({
      data: { ...dto, code: genCode() },
      include: CASE_INCLUDE,
    });
  }

  findAll() {
    return this.prisma.patientCase.findMany({
      include: CASE_INCLUDE,
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const found = await this.prisma.patientCase.findUnique({
      where: { id },
      include: {
        ...CASE_INCLUDE,
        tickets: true,
        rfqs: { include: { lines: true } },
        quotes: { include: { options: true } },
        orders: true,
        prescriptions: true,
      },
    });
    if (!found) throw new NotFoundException(`Patient case ${id} not found`);
    return found;
  }

  async update(id: string, dto: UpdatePatientCaseDto) {
    await this.findOne(id);
    return this.prisma.patientCase.update({ where: { id }, data: dto, include: CASE_INCLUDE });
  }

  async addTimelineEntry(caseId: string, dto: AddTimelineEntryDto) {
    await this.findOne(caseId);
    return this.prisma.caseTimelineEntry.create({ data: { ...dto, caseId } });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.patientCase.delete({ where: { id } });
    return { success: true };
  }
}
