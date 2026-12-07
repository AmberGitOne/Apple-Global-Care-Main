import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertSlaTargetDto } from './dto/upsert-sla-target.dto';

@Injectable()
export class SlaTargetsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.slaTarget.findMany({ orderBy: { desk: 'asc' } });
  }

  /** Mirrors the legacy per-desk SLA input's onchange handler (save on blur/change). */
  upsert(dto: UpsertSlaTargetDto) {
    return this.prisma.slaTarget.upsert({
      where: { desk: dto.desk },
      create: dto,
      update: { firstReply: dto.firstReply },
    });
  }
}
