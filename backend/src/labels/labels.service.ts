import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLabelDto } from './dto/create-label.dto';

@Injectable()
export class LabelsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateLabelDto) {
    return this.prisma.label.create({ data: dto });
  }

  findAll() {
    return this.prisma.label.findMany({ orderBy: { name: 'asc' } });
  }

  async remove(id: string) {
    const label = await this.prisma.label.findUnique({ where: { id } });
    if (!label) throw new NotFoundException(`Label ${id} not found`);
    await this.prisma.label.delete({ where: { id } });
    return { success: true };
  }
}
