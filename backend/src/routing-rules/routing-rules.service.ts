import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoutingRuleDto } from './dto/create-routing-rule.dto';
import { UpdateRoutingRuleDto } from './dto/update-routing-rule.dto';

// Mirrors the legacy Admin screen's "Routing rules, margin floor, SLA targets"
// card — ordered list of keyword → desk rules, re-orderable via "Up".
@Injectable()
export class RoutingRulesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateRoutingRuleDto) {
    const count = await this.prisma.routingRule.count();
    return this.prisma.routingRule.create({
      data: { ...dto, position: dto.position ?? count },
    });
  }

  findAll() {
    return this.prisma.routingRule.findMany({ orderBy: { position: 'asc' } });
  }

  async update(id: string, dto: UpdateRoutingRuleDto) {
    await this.findOneOrThrow(id);
    return this.prisma.routingRule.update({ where: { id }, data: dto });
  }

  /** Moves a rule one position earlier — mirrors the legacy "Up" link. */
  async moveUp(id: string) {
    const rule = await this.findOneOrThrow(id);
    const above = await this.prisma.routingRule.findFirst({
      where: { position: { lt: rule.position } },
      orderBy: { position: 'desc' },
    });
    if (!above) return rule;

    await this.prisma.$transaction([
      this.prisma.routingRule.update({
        where: { id: rule.id },
        data: { position: above.position },
      }),
      this.prisma.routingRule.update({
        where: { id: above.id },
        data: { position: rule.position },
      }),
    ]);
    return this.findAll();
  }

  async remove(id: string) {
    await this.findOneOrThrow(id);
    await this.prisma.routingRule.delete({ where: { id } });
    return { success: true };
  }

  private async findOneOrThrow(id: string) {
    const rule = await this.prisma.routingRule.findUnique({ where: { id } });
    if (!rule) throw new NotFoundException(`Routing rule ${id} not found`);
    return rule;
  }
}
