import { Injectable, NotFoundException } from '@nestjs/common';
import { MessageSide, Prisma, TicketFolder, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Paginated } from '../common/dto/pagination-query.dto';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { CreateMessageDto } from './dto/create-message.dto';

// Shape NestJS's FilesInterceptor/FileInterceptor populate req.file(s) with —
// matches Express.Multer.File without needing the @types/multer namespace
// import in every call site that passes these through.
export interface UploadedFileLike {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const TICKET_INCLUDE = {
  owner: { select: { id: true, name: true, initials: true } },
  labels: { include: { label: true } },
  messages: {
    orderBy: { sentAt: 'asc' as const },
    include: {
      // select, not include, on attachments: the raw file `data` (Bytes)
      // must never be sent in a JSON response — attachments are fetched
      // separately via GET /tickets/:id/attachments/:attachmentId, so the
      // message thread only ever needs each attachment's own metadata to
      // render a download link/icon per message.
      attachments: { select: { id: true, filename: true, mimeType: true, size: true } },
    },
  },
  case: { select: { id: true, code: true, patientName: true } },
};

// The mailbox list view (findAll) never renders message bodies — only
// fromName/subject/preview/channel/desk/starred/unread/updatedAt per row —
// so including the full `messages` relation there (as TICKET_INCLUDE does)
// means every paginated list fetch was transferring every synced Gmail
// thread's complete message text for all 25 rows on every page load, even
// though none of it was ever used. That's the real cause of the mailbox
// feeling slow to load/refresh, especially once messages carry full email
// bodies instead of short snippets. The list query uses this lighter
// include instead; only the single-ticket detail view needs `messages`.
const TICKET_LIST_INCLUDE = {
  owner: TICKET_INCLUDE.owner,
  labels: TICKET_INCLUDE.labels,
  case: TICKET_INCLUDE.case,
};

function genCode() {
  return `TK-${Math.floor(10000 + Math.random() * 89999)}`;
}

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  /** Mirrors the legacy routeDesk(): keyword rules → desk, else "Support". */
  async routeDesk(subject: string): Promise<string> {
    const rules = await this.prisma.routingRule.findMany({ orderBy: { position: 'asc' } });
    const text = subject.toLowerCase();
    for (const rule of rules) {
      const keywords = rule.keywords.split('|');
      if (keywords.some((k) => text.includes(k.toLowerCase()))) {
        return rule.desk;
      }
    }
    return 'SUPPORT';
  }

  async create(dto: CreateTicketDto, files: UploadedFileLike[] = []) {
    const desk = dto.desk ?? ((await this.routeDesk(dto.subject)) as any);
    const hasAttachment = (dto.hasAttachment ?? false) || files.length > 0;
    // A ticket's opening message only exists when `body` (or an attachment)
    // is supplied, so attachments can only be created nested under it here —
    // Prisma's nested-write syntax below runs inside the same insert as the
    // ticket + message, keeping it all in one transaction.
    const attachmentsData = files.map((f) => ({
      filename: f.originalname,
      mimeType: f.mimetype,
      size: f.size,
      data: f.buffer,
    }));
    return this.prisma.ticket.create({
      data: {
        code: genCode(),
        fromName: dto.fromName,
        fromKind: dto.fromKind,
        subject: dto.subject,
        preview: dto.preview ?? dto.body?.slice(0, 120),
        channel: dto.channel,
        desk,
        priority: dto.priority,
        hasAttachment,
        caseId: dto.caseId,
        ownerId: dto.ownerId,
        messages:
          dto.body || files.length > 0
            ? {
                create: [
                  {
                    side: MessageSide.IN,
                    channel: dto.channel,
                    body: dto.body ?? '',
                    attachments: attachmentsData.length ? { create: attachmentsData } : undefined,
                  },
                ],
              }
            : undefined,
      },
      include: TICKET_INCLUDE,
    });
  }

  async findAll(query: QueryTicketsDto): Promise<Paginated<any>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 25;

    const where: Prisma.TicketWhereInput = {
      folder: query.folder,
      desk: query.desk,
      channel: query.channel,
      priority: query.priority,
      status: query.status,
      unread: query.unreadOnly ? true : undefined,
      hasAttachment: query.hasAttachment ? true : undefined,
      labels: query.labelId ? { some: { labelId: query.labelId } } : undefined,
      OR: query.q
        ? [
            { subject: { contains: query.q, mode: 'insensitive' } },
            { fromName: { contains: query.q, mode: 'insensitive' } },
            { preview: { contains: query.q, mode: 'insensitive' } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        include: TICKET_LIST_INCLUDE,
        // lastMessageAt, not updatedAt: updatedAt is bumped by Prisma's
        // @updatedAt on *any* write to the row (opening it, starring it,
        // toggling a label, ...), so sorting/displaying by it made the
        // mailbox's "time received" column (and its newest-first order) show
        // whenever a ticket was last clicked rather than when its last real
        // message actually arrived. See prisma/schema.prisma's comment on
        // Ticket.lastMessageAt for the full explanation.
        orderBy: { lastMessageAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: TICKET_INCLUDE,
    });
    if (!ticket) throw new NotFoundException(`Ticket ${id} not found`);
    return ticket;
  }

  /** Opens a ticket: marks it read (mirrors the legacy openTicket()). */
  async open(id: string) {
    await this.findOne(id);
    return this.prisma.ticket.update({
      where: { id },
      data: { unread: false },
      include: TICKET_INCLUDE,
    });
  }

  async update(id: string, dto: UpdateTicketDto) {
    await this.findOne(id);
    return this.prisma.ticket.update({ where: { id }, data: dto, include: TICKET_INCLUDE });
  }

  /** Update deal-pipeline status (Open → Answered → Quotation Sent → Follow-up → Deal Closed). */
  async updateStatus(id: string, status: TicketStatus) {
    await this.findOne(id);
    return this.prisma.ticket.update({
      where: { id },
      data: { status },
      include: TICKET_INCLUDE,
    });
  }

  /** Soft delete: moves to Trash (mirrors the legacy mailbox's delete action). */
  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.ticket.update({ where: { id }, data: { folder: TicketFolder.TRASH } });
    return { success: true };
  }

  /** Restores a trashed ticket back to the inbox. */
  async restore(id: string) {
    await this.findOne(id);
    return this.prisma.ticket.update({
      where: { id },
      data: { folder: TicketFolder.INBOX },
      include: TICKET_INCLUDE,
    });
  }

  /** Permanently deletes a ticket (and its messages/labels via cascade).
   *  Only meaningful from Trash — mirrors Gmail's "Delete forever". */
  async purge(id: string) {
    await this.findOne(id);
    await this.prisma.ticket.delete({ where: { id } });
    return { success: true };
  }

  /** Reply / internal note (mirrors the composer's "Send reply" / "Save note"). */
  async addMessage(
    id: string,
    authorId: string | undefined,
    dto: CreateMessageDto,
    files: UploadedFileLike[] = [],
  ) {
    const ticket = await this.findOne(id);

    const message = await this.prisma.ticketMessage.create({
      data: {
        ticketId: id,
        authorId,
        side: dto.isNote ? MessageSide.NOTE : MessageSide.OUT,
        channel: dto.channel ?? ticket.channel,
        body: dto.body,
        isNote: dto.isNote ?? false,
        attachments: files.length
          ? {
              create: files.map((f) => ({
                filename: f.originalname,
                mimeType: f.mimetype,
                size: f.size,
                data: f.buffer,
              })),
            }
          : undefined,
      },
      include: { attachments: { select: { id: true, filename: true, mimeType: true, size: true } } },
    });

    let folder: TicketFolder | undefined;
    if (!dto.isNote && dto.after === 'closed') folder = TicketFolder.CLOSED;

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        folder,
        unread: false,
        hasAttachment: files.length > 0 ? true : undefined,
        // Internal notes aren't a message the customer sent or received, so
        // they don't count as new mail activity for the mailbox's "time
        // received" column — only a real reply does.
        lastMessageAt: dto.isNote ? undefined : message.sentAt,
      },
      include: TICKET_INCLUDE,
    });

    return { message, ticket: updated };
  }

  /** Fetches one attachment's raw bytes for download/preview — verifies it
   *  actually belongs to the given ticket first, so a valid attachment id
   *  can't be used to read a file that belongs to an unrelated ticket. */
  async getAttachment(ticketId: string, attachmentId: string) {
    const attachment = await this.prisma.ticketAttachment.findFirst({
      where: { id: attachmentId, message: { ticketId } },
    });
    if (!attachment) throw new NotFoundException('Attachment not found');
    return attachment;
  }

  /** Bulk folder/label actions (mirrors the legacy bulk(action) on selected rows). */
  async bulkUpdate(ids: string[], data: Partial<{ folder: TicketFolder; starred: boolean }>) {
    await this.prisma.ticket.updateMany({ where: { id: { in: ids } }, data });
    return { success: true, count: ids.length };
  }

  async addLabel(ticketId: string, labelId: string) {
    await this.findOne(ticketId);
    await this.prisma.ticketLabel.upsert({
      where: { ticketId_labelId: { ticketId, labelId } },
      create: { ticketId, labelId },
      update: {},
    });
    return this.findOne(ticketId);
  }

  async removeLabel(ticketId: string, labelId: string) {
    await this.prisma.ticketLabel
      .delete({ where: { ticketId_labelId: { ticketId, labelId } } })
      .catch(() => undefined);
    return this.findOne(ticketId);
  }

  /** Counts per folder, used for the mailbar chip badges (Inbox 33, Sent 3, ...). */
  async folderCounts() {
    const grouped = await this.prisma.ticket.groupBy({
      by: ['folder'],
      _count: { _all: true },
    });
    return Object.fromEntries(grouped.map((g) => [g.folder, g._count._all]));
  }
}
