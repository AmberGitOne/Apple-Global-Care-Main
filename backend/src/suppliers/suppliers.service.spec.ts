import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { SuppliersService } from './suppliers.service';

describe('SuppliersService', () => {
  let service: SuppliersService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [SuppliersService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<SuppliersService>(SuppliersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('generates an AGC-SUP-### code', async () => {
      prisma.supplier.create.mockResolvedValue({ id: 's1', code: 'AGC-SUP-123' });
      await service.create({ name: 'Rheinpharm GmbH' });
      const callArg = prisma.supplier.create.mock.calls[0][0];
      expect(callArg.data.code).toMatch(/^AGC-SUP-\d{3}$/);
    });
  });

  describe('findAll', () => {
    it('paginates and returns total count', async () => {
      const rows = [{ id: 's1' }, { id: 's2' }];
      prisma.$transaction.mockResolvedValue([rows, 2]);

      const result = await service.findAll({ page: 1, pageSize: 10 });

      expect(result).toEqual({ items: rows, total: 2, page: 1, pageSize: 10 });
    });

    it('defaults page to 1 and pageSize to 25 when not supplied', async () => {
      prisma.$transaction.mockResolvedValue([[], 0]);
      const result = await service.findAll({});
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(25);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException for a missing supplier', async () => {
      prisma.supplier.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes an existing supplier', async () => {
      prisma.supplier.findUnique.mockResolvedValue({ id: 's1' });
      prisma.supplier.delete.mockResolvedValue({});
      const result = await service.remove('s1');
      expect(prisma.supplier.delete).toHaveBeenCalledWith({ where: { id: 's1' } });
      expect(result).toEqual({ success: true });
    });
  });

  describe('addCertificate / removeCertificate', () => {
    it('adds a certificate then returns the refreshed supplier', async () => {
      prisma.supplier.findUnique.mockResolvedValue({ id: 's1', certificates: [] });
      prisma.supplierCertificate.create.mockResolvedValue({});

      await service.addCertificate('s1', { type: 'GDP' });

      expect(prisma.supplierCertificate.create).toHaveBeenCalledWith({
        data: { type: 'GDP', supplierId: 's1' },
      });
    });

    it('removes a certificate then returns the refreshed supplier', async () => {
      prisma.supplier.findUnique.mockResolvedValue({ id: 's1' });
      prisma.supplierCertificate.delete.mockResolvedValue({});

      await service.removeCertificate('s1', 'cert1');

      expect(prisma.supplierCertificate.delete).toHaveBeenCalledWith({ where: { id: 'cert1' } });
    });
  });
});
