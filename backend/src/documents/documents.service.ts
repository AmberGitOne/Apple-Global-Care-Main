import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, CommercialDocType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Paginated } from '../common/dto/pagination-query.dto';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { QueryDocumentsDto } from './dto/query-documents.dto';
import { SendDocumentDto } from './dto/send-document.dto';
import { renderCommercialDocumentPdf } from './pdf/commercial-document.pdf';
import { MailService } from './mail.service';

const DOC_INCLUDE = { createdBy: { select: { id: true, name: true, initials: true } } };

function prefixFor(type: CommercialDocType): string {
  if (type === CommercialDocType.PROFORMA_INVOICE) return 'PI';
  if (type === CommercialDocType.QUOTATION) return 'QT';
  return 'PO';
}

function genDocNumber(type: CommercialDocType): string {
  const year = new Date().getFullYear();
  const seq = Math.floor(1000 + Math.random() * 8999);
  return `${prefixFor(type)}-${year}-${seq}`;
}

@Injectable()
export class DocumentsService {
  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private mail: MailService,
  ) {}

  create(dto: CreateDocumentDto, createdById?: string) {
    const { lineItems, ...rest } = dto;
    return this.prisma.commercialDocument.create({
      data: {
        ...rest,
        lineItems: lineItems as unknown as Prisma.InputJsonValue,
        docNumber: genDocNumber(dto.type),
        createdById,
      },
      include: DOC_INCLUDE,
    });
  }

  async findAll(query: QueryDocumentsDto): Promise<Paginated<any>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const where: Prisma.CommercialDocumentWhereInput = {
      type: query.type,
      status: query.status,
      OR: query.q
        ? [
            { docNumber: { contains: query.q, mode: 'insensitive' } },
            { partyName: { contains: query.q, mode: 'insensitive' } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.commercialDocument.findMany({
        where,
        include: DOC_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.commercialDocument.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const document = await this.prisma.commercialDocument.findUnique({
      where: { id },
      include: DOC_INCLUDE,
    });
    if (!document) throw new NotFoundException(`Document ${id} not found`);
    return document;
  }

  async update(id: string, dto: UpdateDocumentDto) {
    await this.findOne(id);
    const { lineItems, ...rest } = dto;
    return this.prisma.commercialDocument.update({
      where: { id },
      data: {
        ...rest,
        lineItems: lineItems ? (lineItems as unknown as Prisma.InputJsonValue) : undefined,
      },
      include: DOC_INCLUDE,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.commercialDocument.delete({ where: { id } });
    return { success: true };
  }

  /** Renders the document's current state as a PDF Buffer (used for both
   *  preview-download and as the email attachment). */
  async renderPdf(id: string): Promise<{ filename: string; buffer: Buffer }> {
    const document = await this.findOne(id);
    const company = this.config.get('company') as {
      name: string;
      address: string;
      phone: string;
      email: string;
      gstin: string;
      state: string;
      bankSwift: string;
      drugLicence: string;
      logoPath: string;
      signaturePath: string;
      bankName: string;
      bankAccount: string;
      bankIfsc: string;
      fontRegularPath: string;
      fontBoldPath: string;
    };

    const buffer = await renderCommercialDocumentPdf(
      {
        type: document.type,
        docNumber: document.docNumber,
        createdAt: document.createdAt,
        partyName: document.partyName,
        partyAddress: document.partyAddress,
        partyEmail: document.partyEmail,
        preparedBy: document.createdBy?.name ?? null,
        partyGstin: document.partyGstin,
        partyState: document.partyState,
        placeOfSupply: document.placeOfSupply,
        dueDate: document.dueDate,
        terms: document.terms,
        lineItems: document.lineItems as any,
        currency: document.currency,
        shipping: document.shipping,
        advancePaid: document.advancePaid,
        notes: document.notes,
        paymentTerms: document.paymentTerms,
        deliveryTerms: document.deliveryTerms,
        priceBasis: document.priceBasis,
        samplesTerms: document.samplesTerms,
        documentsOnOrder: document.documentsOnOrder,
        termsAndConditions: document.termsAndConditions,
        bankName: document.bankName,
        bankAccount: document.bankAccount,
        bankIfsc: document.bankIfsc,
      },
      company,
    );

    return { filename: `${document.docNumber}.pdf`, buffer };
  }

  /** Renders the PDF, emails it as an attachment, and marks the document SENT. */
  async send(id: string, dto: SendDocumentDto) {
    const document = await this.findOne(id);
    const { filename, buffer } = await this.renderPdf(id);

    const docKind =
      document.type === CommercialDocType.PROFORMA_INVOICE
        ? 'Proforma Invoice'
        : document.type === CommercialDocType.QUOTATION
          ? 'Quotation'
          : 'Purchase Order';
    await this.mail.sendWithAttachment({
      to: dto.to,
      subject: dto.subject || `${docKind} ${document.docNumber} from Apple Globalcare`,
      text:
        dto.message ||
        `Dear ${document.partyName},\n\nPlease find attached ${docKind} ${document.docNumber}.\n\nRegards,\nApple Globalcare`,
      attachmentFilename: filename,
      attachmentBuffer: buffer,
    });

    return this.prisma.commercialDocument.update({
      where: { id },
      data: { status: 'SENT', sentAt: new Date(), sentTo: dto.to },
      include: DOC_INCLUDE,
    });
  }
}
