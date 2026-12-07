import { Injectable, NotFoundException } from '@nestjs/common';
import { QuoteStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQuoteDto } from './dto/create-quote.dto';
import { CreateQuoteOptionDto } from './dto/create-quote-option.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `QT-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

const QUOTE_INCLUDE = {
  options: true,
  log: { orderBy: { occurredAt: 'desc' as const } },
  case: { select: { id: true, code: true, patientName: true } },
};

@Injectable()
export class QuotesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateQuoteDto) {
    return this.prisma.quote.create({
      data: { ...dto, code: genCode() },
      include: QUOTE_INCLUDE,
    });
  }

  findAll() {
    return this.prisma.quote.findMany({ include: QUOTE_INCLUDE, orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const quote = await this.prisma.quote.findUnique({ where: { id }, include: QUOTE_INCLUDE });
    if (!quote) throw new NotFoundException(`Quote ${id} not found`);
    return quote;
  }

  async addOption(quoteId: string, dto: CreateQuoteOptionDto) {
    await this.findOne(quoteId);
    await this.prisma.quoteOption.create({ data: { ...dto, quoteId } });
    return this.findOne(quoteId);
  }

  async updateOption(quoteId: string, optionId: string, dto: Partial<CreateQuoteOptionDto>) {
    await this.findOne(quoteId);
    await this.prisma.quoteOption.update({ where: { id: optionId }, data: dto });
    return this.findOne(quoteId);
  }

  /** Mirrors "send quote" / "mark accepted" actions on the Quotes screen. */
  async setStatus(id: string, status: QuoteStatus) {
    await this.findOne(id);
    await this.prisma.quote.update({ where: { id }, data: { status } });
    await this.prisma.quoteLogEntry.create({
      data: { quoteId: id, text: `Quote status set to ${status}`, by: 'system' },
    });
    return this.findOne(id);
  }

  async addLog(quoteId: string, text: string, by?: string) {
    await this.findOne(quoteId);
    await this.prisma.quoteLogEntry.create({ data: { quoteId, text, by } });
    return this.findOne(quoteId);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.quote.delete({ where: { id } });
    return { success: true };
  }
}
