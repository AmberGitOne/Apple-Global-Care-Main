import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { QueryOrdersDto } from './dto/query-orders.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `OR-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

const ORDER_INCLUDE = {
  log: { orderBy: { occurredAt: 'desc' as const } },
  qaRelease: true,
  warehouseItem: true,
  coldChainShipment: true,
  case: { select: { id: true, code: true, patientName: true } },
};

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateOrderDto) {
    return this.prisma.order.create({ data: { ...dto, code: genCode() }, include: ORDER_INCLUDE });
  }

  findAll(query: QueryOrdersDto) {
    const where: Prisma.OrderWhereInput = {
      stage: query.stage,
      coldChain: query.coldChainOnly ? true : undefined,
    };
    return this.prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
    if (!order) throw new NotFoundException(`Order ${id} not found`);
    return order;
  }

  async update(id: string, dto: UpdateOrderDto) {
    await this.findOne(id);
    return this.prisma.order.update({ where: { id }, data: dto, include: ORDER_INCLUDE });
  }

  /** Moves an order to the next fulfilment-pipeline stage (0..4). */
  async advanceStage(id: string, by?: string) {
    const order = await this.findOne(id);
    const stage = Math.min(order.stage + 1, 4);
    const updated = await this.prisma.order.update({
      where: { id },
      data: { stage, deliveredAt: stage === 4 ? new Date() : undefined },
      include: ORDER_INCLUDE,
    });
    await this.prisma.orderLogEntry.create({
      data: { orderId: id, text: `Moved to stage ${stage}`, by },
    });
    return updated;
  }

  async addLog(id: string, text: string, by?: string) {
    await this.findOne(id);
    await this.prisma.orderLogEntry.create({ data: { orderId: id, text, by } });
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.order.delete({ where: { id } });
    return { success: true };
  }
}
