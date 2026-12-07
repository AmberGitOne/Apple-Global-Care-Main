import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [OrdersService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<OrdersService>(OrdersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('generates an OR-YYYY-#### code and persists the order', async () => {
      prisma.order.create.mockResolvedValue({ id: 'o1', code: 'OR-2026-1234' });
      const result = await service.create({ drug: 'Imatinib', customerName: 'Den R.' });
      expect(prisma.order.create).toHaveBeenCalled();
      const callArg = prisma.order.create.mock.calls[0][0];
      expect(callArg.data.code).toMatch(/^OR-\d{4}-\d{4}$/);
      expect(result).toEqual({ id: 'o1', code: 'OR-2026-1234' });
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when the order does not exist', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });

    it('returns the order when found', async () => {
      prisma.order.findUnique.mockResolvedValue({ id: 'o1', stage: 0 });
      const result = await service.findOne('o1');
      expect(result).toEqual({ id: 'o1', stage: 0 });
    });
  });

  describe('advanceStage', () => {
    it('increments the stage by one and logs the move', async () => {
      prisma.order.findUnique.mockResolvedValue({ id: 'o1', stage: 1 });
      prisma.order.update.mockResolvedValue({ id: 'o1', stage: 2 });
      prisma.orderLogEntry.create.mockResolvedValue({});

      const result = await service.advanceStage('o1', 'Liam C.');

      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: 'o1' },
        data: { stage: 2, deliveredAt: undefined },
        include: expect.any(Object),
      });
      expect(prisma.orderLogEntry.create).toHaveBeenCalledWith({
        data: { orderId: 'o1', text: 'Moved to stage 2', by: 'Liam C.' },
      });
      expect(result.stage).toBe(2);
    });

    it('caps the stage at 4 and stamps deliveredAt', async () => {
      prisma.order.findUnique.mockResolvedValue({ id: 'o1', stage: 4 });
      prisma.order.update.mockResolvedValue({ id: 'o1', stage: 4 });
      prisma.orderLogEntry.create.mockResolvedValue({});

      await service.advanceStage('o1');

      const updateArg = prisma.order.update.mock.calls[0][0];
      expect(updateArg.data.stage).toBe(4);
      expect(updateArg.data.deliveredAt).toBeInstanceOf(Date);
    });
  });

  describe('remove', () => {
    it('throws NotFoundException for a missing order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
    });

    it('deletes an existing order', async () => {
      prisma.order.findUnique.mockResolvedValue({ id: 'o1' });
      prisma.order.delete.mockResolvedValue({});
      const result = await service.remove('o1');
      expect(prisma.order.delete).toHaveBeenCalledWith({ where: { id: 'o1' } });
      expect(result).toEqual({ success: true });
    });
  });
});
