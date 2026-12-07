import { Injectable, NotFoundException } from '@nestjs/common';
import { QaStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateQaReleaseDto } from './dto/create-qa-release.dto';

const QA_INCLUDE = {
  checks: { orderBy: { position: 'asc' as const } },
  deviations: true,
  order: { select: { id: true, code: true, customerName: true } },
};

@Injectable()
export class QaReleasesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateQaReleaseDto) {
    return this.prisma.qaRelease.create({ data: dto, include: QA_INCLUDE });
  }

  findAll(status?: QaStatus) {
    return this.prisma.qaRelease.findMany({
      where: { status },
      include: QA_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const qa = await this.prisma.qaRelease.findUnique({ where: { id }, include: QA_INCLUDE });
    if (!qa) throw new NotFoundException(`QA release ${id} not found`);
    return qa;
  }

  async addCheck(id: string, label: string, detail: string | undefined, passed: boolean) {
    await this.findOne(id);
    const position = await this.prisma.qaCheck.count({ where: { qaReleaseId: id } });
    await this.prisma.qaCheck.create({
      data: { qaReleaseId: id, label, detail, passed, position },
    });
    return this.findOne(id);
  }

  /** Release / quarantine a batch (mirrors the legacy renderQA() status actions). */
  async setStatus(id: string, status: QaStatus, quarantineReason?: string) {
    await this.findOne(id);
    return this.prisma.qaRelease.update({
      where: { id },
      data: { status, quarantineReason },
      include: QA_INCLUDE,
    });
  }
}
