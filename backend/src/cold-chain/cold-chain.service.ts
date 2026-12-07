import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateShipmentDto } from './dto/create-shipment.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `SHP-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

@Injectable()
export class ColdChainService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateShipmentDto) {
    return this.prisma.coldChainShipment.create({ data: { ...dto, code: genCode() } });
  }

  findAll() {
    return this.prisma.coldChainShipment.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const shipment = await this.prisma.coldChainShipment.findUnique({ where: { id } });
    if (!shipment) throw new NotFoundException(`Shipment ${id} not found`);
    return shipment;
  }

  /** Records the excursion decision made on the Cold Chain screen (release / hold / CAPA). */
  async recordDecision(id: string, decision: string, capaRequired: boolean) {
    await this.findOne(id);
    return this.prisma.coldChainShipment.update({
      where: { id },
      data: { decision, capaRequired },
    });
  }

  async updateExcursionState(id: string, excursionState: string) {
    await this.findOne(id);
    return this.prisma.coldChainShipment.update({ where: { id }, data: { excursionState } });
  }
}
