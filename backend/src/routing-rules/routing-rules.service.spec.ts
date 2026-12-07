import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { RoutingRulesService } from './routing-rules.service';

describe('RoutingRulesService', () => {
  let service: RoutingRulesService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [RoutingRulesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<RoutingRulesService>(RoutingRulesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('appends the new rule at the end of the ordered list by default', async () => {
      prisma.routingRule.count.mockResolvedValue(3);
      prisma.routingRule.create.mockResolvedValue({ id: 'r4', position: 3 });

      await service.create({ keywords: 'rfq|supplier', desk: 'SOURCING' });

      expect(prisma.routingRule.create).toHaveBeenCalledWith({
        data: { keywords: 'rfq|supplier', desk: 'SOURCING', position: 3 },
      });
    });

    it('respects an explicit position if supplied', async () => {
      prisma.routingRule.count.mockResolvedValue(5);
      prisma.routingRule.create.mockResolvedValue({});
      await service.create({ keywords: 'x', desk: 'SALES', position: 0 });
      expect(prisma.routingRule.create).toHaveBeenCalledWith({
        data: { keywords: 'x', desk: 'SALES', position: 0 },
      });
    });
  });

  describe('moveUp', () => {
    it('throws NotFoundException for a missing rule', async () => {
      prisma.routingRule.findUnique.mockResolvedValue(null);
      await expect(service.moveUp('missing')).rejects.toThrow(NotFoundException);
    });

    it('is a no-op when the rule is already first', async () => {
      prisma.routingRule.findUnique.mockResolvedValue({ id: 'r1', position: 0 });
      prisma.routingRule.findFirst.mockResolvedValue(null);

      const result = await service.moveUp('r1');

      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(result).toEqual({ id: 'r1', position: 0 });
    });

    it('swaps positions with the rule immediately above it', async () => {
      prisma.routingRule.findUnique.mockResolvedValue({ id: 'r2', position: 1 });
      prisma.routingRule.findFirst.mockResolvedValue({ id: 'r1', position: 0 });
      prisma.$transaction.mockResolvedValue([{}, {}]);
      prisma.routingRule.findMany.mockResolvedValue([
        { id: 'r2', position: 0 },
        { id: 'r1', position: 1 },
      ]);

      const result = await service.moveUp('r2');

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(Array.isArray(result)).toBe(true);
      expect((result as { id: string }[])[0].id).toBe('r2');
    });
  });

  describe('remove', () => {
    it('throws NotFoundException for a missing rule', async () => {
      prisma.routingRule.findUnique.mockResolvedValue(null);
      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
    });

    it('deletes an existing rule', async () => {
      prisma.routingRule.findUnique.mockResolvedValue({ id: 'r1' });
      prisma.routingRule.delete.mockResolvedValue({});
      const result = await service.remove('r1');
      expect(result).toEqual({ success: true });
    });
  });
});
