import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRfqDto } from './dto/create-rfq.dto';
import { CreateRfqLineDto } from './dto/create-rfq-line.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `RFQ-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

const RFQ_INCLUDE = {
  lines: true,
  log: { orderBy: { occurredAt: 'desc' as const } },
  case: { select: { id: true, code: true, patientName: true } },
};

@Injectable()
export class RfqsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateRfqDto) {
    const rfq = await this.prisma.rfq.create({
      data: { ...dto, code: genCode() },
      include: RFQ_INCLUDE,
    });
    await this.prisma.rfqLogEntry.create({
      data: { rfqId: rfq.id, text: `RFQ ${rfq.code} created`, by: 'system' },
    });
    return this.findOne(rfq.id);
  }

  findAll() {
    return this.prisma.rfq.findMany({ include: RFQ_INCLUDE, orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const rfq = await this.prisma.rfq.findUnique({ where: { id }, include: RFQ_INCLUDE });
    if (!rfq) throw new NotFoundException(`RFQ ${id} not found`);
    return rfq;
  }

  async addLine(rfqId: string, dto: CreateRfqLineDto) {
    await this.findOne(rfqId);
    await this.prisma.rfqLine.create({ data: { ...dto, rfqId } });
    return this.findOne(rfqId);
  }

  async updateLine(rfqId: string, lineId: string, dto: Partial<CreateRfqLineDto>) {
    await this.findOne(rfqId);
    await this.prisma.rfqLine.update({ where: { id: lineId }, data: dto });
    return this.findOne(rfqId);
  }

  /** Mirrors the legacy "select this option" action on an RFQ line. */
  async selectLine(rfqId: string, lineId: string) {
    await this.findOne(rfqId);
    await this.prisma.rfqLine.updateMany({ where: { rfqId }, data: { selected: false } });
    await this.prisma.rfqLine.update({ where: { id: lineId }, data: { selected: true } });
    return this.findOne(rfqId);
  }

  async addLog(rfqId: string, text: string, by?: string) {
    await this.findOne(rfqId);
    await this.prisma.rfqLogEntry.create({ data: { rfqId, text, by } });
    return this.findOne(rfqId);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.rfq.delete({ where: { id } });
    return { success: true };
  }
}
