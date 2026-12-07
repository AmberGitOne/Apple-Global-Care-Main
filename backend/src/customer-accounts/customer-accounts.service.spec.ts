import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { CustomerAccountsService } from './customer-accounts.service';

describe('CustomerAccountsService', () => {
  let service: CustomerAccountsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [CustomerAccountsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<CustomerAccountsService>(CustomerAccountsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('generates an AGC-ACC-#### code', async () => {
      prisma.customerAccount.create.mockResolvedValue({ id: 'a1', code: 'AGC-ACC-1234' });
      await service.create({ name: "St. James's Hospital" });
      const callArg = prisma.customerAccount.create.mock.calls[0][0];
      expect(callArg.data.code).toMatch(/^AGC-ACC-\d{4}$/);
    });
  });

  describe('findAll', () => {
    it('paginates and returns total count', async () => {
      const rows = [{ id: 'a1' }, { id: 'a2' }];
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
    it('throws NotFoundException for a missing account', async () => {
      prisma.customerAccount.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes an existing account', async () => {
      prisma.customerAccount.findUnique.mockResolvedValue({ id: 'a1' });
      prisma.customerAccount.delete.mockResolvedValue({});
      const result = await service.remove('a1');
      expect(prisma.customerAccount.delete).toHaveBeenCalledWith({ where: { id: 'a1' } });
      expect(result).toEqual({ success: true });
    });
  });

  describe('kpis', () => {
    it('aggregates active/over-limit/renewal-due counts and total exposure', async () => {
      prisma.$transaction.mockResolvedValue([214, 3, 5, { _sum: { exposure: 1420000 } }]);

      const result = await service.kpis();

      expect(result).toEqual({
        activeAccounts: 214,
        creditExposure: 1420000,
        overLimit: 3,
        licenceRenewalsDue: 5,
      });
    });

    it('defaults exposure to 0 when there are no accounts', async () => {
      prisma.$transaction.mockResolvedValue([0, 0, 0, { _sum: { exposure: null } }]);
      const result = await service.kpis();
      expect(result.creditExposure).toBe(0);
    });
  });
});
