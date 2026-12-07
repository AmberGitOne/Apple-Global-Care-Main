import { Injectable, NotFoundException } from '@nestjs/common';
import { WarehouseStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWarehouseItemDto } from './dto/create-warehouse-item.dto';

// Mirrors the legacy WHST state machine: queued → picking → picked → packed
// → (qa | held) → gone, each with its own CTA label on the Warehouse screen.
const NEXT_STATUS: Partial<Record<WarehouseStatus, WarehouseStatus>> = {
  QUEUED: WarehouseStatus.PICKING,
  PICKING: WarehouseStatus.PICKED,
  PICKED: WarehouseStatus.PACKED,
  PACKED: WarehouseStatus.GONE,
};

@Injectable()
export class WarehouseService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateWarehouseItemDto) {
    return this.prisma.warehouseItem.create({ data: dto });
  }

  findAll(status?: WarehouseStatus) {
    return this.prisma.warehouseItem.findMany({
      where: { status },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const item = await this.prisma.warehouseItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Warehouse item ${id} not found`);
    return item;
  }

  /** Advances one step along the pick → pack → dispatch flow. */
  async advance(id: string) {
    const item = await this.findOne(id);
    const next = NEXT_STATUS[item.status];
    if (!next) return item;
    return this.prisma.warehouseItem.update({ where: { id }, data: { status: next } });
  }

  async hold(id: string) {
    await this.findOne(id);
    return this.prisma.warehouseItem.update({
      where: { id },
      data: { status: WarehouseStatus.HELD },
    });
  }

  async markPhotographed(id: string) {
    await this.findOne(id);
    return this.prisma.warehouseItem.update({ where: { id }, data: { photographed: true } });
  }
}
