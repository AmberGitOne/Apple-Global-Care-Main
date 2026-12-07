import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { HolidaysService } from './holidays.service';

describe('HolidaysService', () => {
  let service: HolidaysService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [HolidaysService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get<HolidaysService>(HolidaysService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('approveRequest', () => {
    it('throws NotFoundException for a missing request', async () => {
      prisma.holidayRequest.findUnique.mockResolvedValue(null);
      await expect(service.approveRequest('missing')).rejects.toThrow(NotFoundException);
    });

    it('creates the real holiday for an ADD request, then deletes the request', async () => {
      prisma.holidayRequest.findUnique.mockResolvedValue({
        id: 'hr1',
        action: 'ADD',
        date: '14 Nov 2026',
        name: "Founder's Day",
        office: 'All offices',
        type: null,
      });
      prisma.holiday.create.mockResolvedValue({});
      prisma.holidayRequest.delete.mockResolvedValue({});

      const result = await service.approveRequest('hr1');

      expect(prisma.holiday.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          date: '14 Nov 2026',
          name: "Founder's Day",
          type: 'NATIONAL',
        }),
      });
      expect(prisma.holidayRequest.delete).toHaveBeenCalledWith({ where: { id: 'hr1' } });
      expect(result).toEqual({ success: true });
    });

    it('does not create a holiday for a REMOVE request', async () => {
      prisma.holidayRequest.findUnique.mockResolvedValue({
        id: 'hr2',
        action: 'REMOVE',
        date: null,
        name: null,
      });
      prisma.holidayRequest.delete.mockResolvedValue({});

      await service.approveRequest('hr2');

      expect(prisma.holiday.create).not.toHaveBeenCalled();
      expect(prisma.holidayRequest.delete).toHaveBeenCalled();
    });
  });

  describe('rejectRequest', () => {
    it('deletes the request and still reports success if it was already gone', async () => {
      prisma.holidayRequest.delete.mockRejectedValue(new Error('not found'));
      const result = await service.rejectRequest('already-gone');
      expect(result).toEqual({ success: true });
    });
  });

  describe('removeHoliday', () => {
    it('throws NotFoundException for a missing holiday', async () => {
      prisma.holiday.findUnique.mockResolvedValue(null);
      await expect(service.removeHoliday('missing')).rejects.toThrow(NotFoundException);
    });

    it('deletes an existing holiday', async () => {
      prisma.holiday.findUnique.mockResolvedValue({ id: 'h1' });
      prisma.holiday.delete.mockResolvedValue({});
      const result = await service.removeHoliday('h1');
      expect(result).toEqual({ success: true });
    });
  });
});
