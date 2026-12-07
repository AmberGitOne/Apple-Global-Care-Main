import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { TicketsService } from './tickets.service';

describe('TicketsService', () => {
  let service: TicketsService;
  let prisma: { routingRule: { findMany: jest.Mock } };

  beforeEach(async () => {
    prisma = { routingRule: { findMany: jest.fn() } };

    const module: TestingModule = await Test.createTestingModule({
      providers: [TicketsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('routeDesk', () => {
    it('routes to the matching desk when a keyword matches', async () => {
      prisma.routingRule.findMany.mockResolvedValue([
        { keywords: 'invoice|payment|credit|receipt', desk: 'ACCOUNTS', position: 0 },
        { keywords: 'prescription|rx|dose|side effect', desk: 'PHARMACY', position: 1 },
      ]);

      const desk = await service.routeDesk('Question about my last invoice');
      expect(desk).toBe('ACCOUNTS');
    });

    it('falls back to Support when no rule matches', async () => {
      prisma.routingRule.findMany.mockResolvedValue([
        { keywords: 'invoice|payment', desk: 'ACCOUNTS', position: 0 },
      ]);

      const desk = await service.routeDesk('Just saying hello');
      expect(desk).toBe('SUPPORT');
    });

    it('is case-insensitive', async () => {
      prisma.routingRule.findMany.mockResolvedValue([
        { keywords: 'rfq|supplier|sourcing', desk: 'SOURCING', position: 0 },
      ]);

      const desk = await service.routeDesk('Need a new SUPPLIER for this molecule');
      expect(desk).toBe('SOURCING');
    });
  });
});
