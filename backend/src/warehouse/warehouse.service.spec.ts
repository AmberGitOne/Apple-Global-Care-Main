import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { WarehouseService } from './warehouse.service';

describe('WarehouseService', () => {
  let service: WarehouseService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [WarehouseService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<WarehouseService>(WarehouseService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('throws NotFoundException for a missing item', async () => {
      prisma.warehouseItem.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('advance', () => {
    it.each([
      ['QUEUED', 'PICKING'],
      ['PICKING', 'PICKED'],
      ['PICKED', 'PACKED'],
      ['PACKED', 'GONE'],
    ])('moves %s to %s', async (from, to) => {
      prisma.warehouseItem.findUnique.mockResolvedValue({ id: 'w1', status: from });
      prisma.warehouseItem.update.mockResolvedValue({ id: 'w1', status: to });

      const result = await service.advance('w1');

      expect(prisma.warehouseItem.update).toHaveBeenCalledWith({
        where: { id: 'w1' },
        data: { status: to },
      });
      expect(result.status).toBe(to);
    });

    it('is a no-op once the item has reached GONE (terminal state)', async () => {
      prisma.warehouseItem.findUnique.mockResolvedValue({ id: 'w1', status: 'GONE' });

      const result = await service.advance('w1');

      expect(prisma.warehouseItem.update).not.toHaveBeenCalled();
      expect(result.status).toBe('GONE');
    });

    it('is a no-op for HELD (not part of the forward flow)', async () => {
      prisma.warehouseItem.findUnique.mockResolvedValue({ id: 'w1', status: 'HELD' });
      const result = await service.advance('w1');
      expect(prisma.warehouseItem.update).not.toHaveBeenCalled();
      expect(result.status).toBe('HELD');
    });
  });

  describe('hold', () => {
    it('sets the status to HELD', async () => {
      prisma.warehouseItem.findUnique.mockResolvedValue({ id: 'w1', status: 'PICKING' });
      prisma.warehouseItem.update.mockResolvedValue({ id: 'w1', status: 'HELD' });

      const result = await service.hold('w1');

      expect(prisma.warehouseItem.update).toHaveBeenCalledWith({
        where: { id: 'w1' },
        data: { status: 'HELD' },
      });
      expect(result.status).toBe('HELD');
    });
  });

  describe('markPhotographed', () => {
    it('flags the item as photographed', async () => {
      prisma.warehouseItem.findUnique.mockResolvedValue({ id: 'w1' });
      prisma.warehouseItem.update.mockResolvedValue({ id: 'w1', photographed: true });

      const result = await service.markPhotographed('w1');

      expect(prisma.warehouseItem.update).toHaveBeenCalledWith({
        where: { id: 'w1' },
        data: { photographed: true },
      });
      expect(result.photographed).toBe(true);
    });
  });
});
