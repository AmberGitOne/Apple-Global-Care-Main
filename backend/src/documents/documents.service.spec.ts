import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { CommercialDocType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { createPrismaMock, type PrismaMock } from '../test/prisma-mock';
import { DocumentsService } from './documents.service';
import { MailService } from './mail.service';

// pdfkit's transitive dependency (fontkit) ships ESM syntax that Jest's
// default ts-jest transform can't parse from inside node_modules (see
// jest's "transformIgnorePatterns" docs) — mocking the renderer here keeps
// this suite focused on DocumentsService's own logic (doc numbering,
// pagination, send/mark-SENT flow) rather than pdfkit's internals. Real PDF
// output is verified by a standalone script, not through Jest — see the
// "Validate" step in the PR/task notes for how it was exercised manually.
jest.mock('./pdf/commercial-document.pdf', () => ({
  renderCommercialDocumentPdf: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4 fake')),
}));

describe('DocumentsService', () => {
  let service: DocumentsService;
  let prisma: PrismaMock;
  let mail: { sendWithAttachment: jest.Mock };

  const COMPANY_CONFIG = {
    name: 'Apple Globalcare Private Limited',
    address: 'Navi Mumbai',
    phone: '9005009556',
    email: 'sales@appleglc.com',
    gstin: '27ABECA6311Q1ZD',
    state: '27-Maharashtra',
    bankSwift: 'ICICINBBCTS',
    drugLicence: 'MH-RZ1-629652',
    logoPath: '',
    signaturePath: '',
  };

  beforeEach(async () => {
    prisma = createPrismaMock();
    mail = { sendWithAttachment: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        { provide: PrismaService, useValue: prisma },
        { provide: MailService, useValue: mail },
        { provide: ConfigService, useValue: { get: jest.fn().mockReturnValue(COMPANY_CONFIG) } },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('generates a PI-#### number for a PROFORMA_INVOICE', async () => {
      prisma.commercialDocument.create.mockResolvedValue({ id: 'd1' });
      await service.create({
        type: CommercialDocType.PROFORMA_INVOICE,
        partyName: 'St. James Hospital',
        lineItems: [{ name: 'Drug A', quantity: 1, pricePerUnit: 100 }],
      } as any);
      const callArg = prisma.commercialDocument.create.mock.calls[0][0];
      expect(callArg.data.docNumber).toMatch(/^PI-\d{4}-\d{4}$/);
    });

    it('generates a PO-#### number for a PURCHASE_ORDER', async () => {
      prisma.commercialDocument.create.mockResolvedValue({ id: 'd2' });
      await service.create({
        type: CommercialDocType.PURCHASE_ORDER,
        partyName: 'Vasudha Pharma Chem Limited',
        lineItems: [{ name: 'Revolade 50 mg', quantity: 2, pricePerUnit: 250 }],
      } as any);
      const callArg = prisma.commercialDocument.create.mock.calls[0][0];
      expect(callArg.data.docNumber).toMatch(/^PO-\d{4}-\d{4}$/);
    });
  });

  describe('findAll', () => {
    it('paginates and returns total count', async () => {
      const rows = [{ id: 'd1' }, { id: 'd2' }];
      prisma.$transaction.mockResolvedValue([rows, 2]);
      const result = await service.findAll({ page: 1, pageSize: 10 } as any);
      expect(result).toEqual({ items: rows, total: 2, page: 1, pageSize: 10 });
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException for a missing document', async () => {
      prisma.commercialDocument.findUnique.mockResolvedValue(null);
      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deletes an existing document', async () => {
      prisma.commercialDocument.findUnique.mockResolvedValue({ id: 'd1' });
      prisma.commercialDocument.delete.mockResolvedValue({});
      const result = await service.remove('d1');
      expect(prisma.commercialDocument.delete).toHaveBeenCalledWith({ where: { id: 'd1' } });
      expect(result).toEqual({ success: true });
    });
  });

  describe('renderPdf', () => {
    it('returns a non-empty PDF buffer named after the doc number', async () => {
      prisma.commercialDocument.findUnique.mockResolvedValue({
        id: 'd1',
        type: CommercialDocType.PURCHASE_ORDER,
        docNumber: 'PO-2026-0001',
        createdAt: new Date('2026-09-17'),
        partyName: 'Vasudha Pharma Chem Limited',
        partyAddress: null,
        partyGstin: null,
        partyState: null,
        placeOfSupply: '27-Maharashtra',
        dueDate: '17/09/2026',
        terms: 'Advance',
        lineItems: [{ name: 'Revolade 50 mg', quantity: 2, pricePerUnit: 250 }],
        currency: '$',
        shipping: 0,
        advancePaid: 0,
        notes: null,
      });

      const result = await service.renderPdf('d1');
      expect(result.filename).toBe('PO-2026-0001.pdf');
      expect(result.buffer.length).toBeGreaterThan(0);
      // PDF files start with the "%PDF-" magic header.
      expect(result.buffer.subarray(0, 5).toString()).toBe('%PDF-');
    });
  });

  describe('send', () => {
    it('emails the rendered PDF and marks the document SENT', async () => {
      prisma.commercialDocument.findUnique.mockResolvedValue({
        id: 'd1',
        type: CommercialDocType.PROFORMA_INVOICE,
        docNumber: 'PI-2026-0001',
        createdAt: new Date('2026-09-04'),
        partyName: 'Den R.',
        partyAddress: null,
        partyGstin: null,
        partyState: null,
        placeOfSupply: null,
        dueDate: null,
        terms: null,
        lineItems: [{ name: 'Service fee', quantity: 1, pricePerUnit: 7180 }],
        currency: '$',
        shipping: 0,
        advancePaid: 0,
        notes: null,
      });
      prisma.commercialDocument.update.mockResolvedValue({ id: 'd1', status: 'SENT' });

      await service.send('d1', { to: 'customer@example.com' });

      expect(mail.sendWithAttachment).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'customer@example.com', attachmentFilename: 'PI-2026-0001.pdf' }),
      );
      expect(prisma.commercialDocument.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'd1' },
          data: expect.objectContaining({ status: 'SENT', sentTo: 'customer@example.com' }),
        }),
      );
    });
  });
});
