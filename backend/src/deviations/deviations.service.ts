import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDeviationDto } from './dto/create-deviation.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `DV-${year}-${Math.floor(100 + Math.random() * 899)}`;
}

@Injectable()
export class DeviationsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateDeviationDto) {
    return this.prisma.deviation.create({ data: { ...dto, code: genCode() } });
  }

  findAll() {
    return this.prisma.deviation.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async updateState(id: string, state: string) {
    const dev = await this.prisma.deviation.findUnique({ where: { id } });
    if (!dev) throw new NotFoundException(`Deviation ${id} not found`);
    return this.prisma.deviation.update({ where: { id }, data: { state } });
  }
}
