import { Injectable, NotFoundException } from '@nestjs/common';
import { MessageSide, Prisma, TicketFolder } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { Paginated } from '../common/dto/pagination-query.dto';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { CreateMessageDto } from './dto/create-message.dto';

const TICKET_INCLUDE = {
  owner: { select: { id: true, name: true, initials: true } },
  labels: { include: { label: true } },
  messages: { orderBy: { sentAt: 'asc' as const } },
  case: { select: { id: true, code: true, patientName: true } },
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

  async create(dto: CreateTicketDto) {
    const desk = dto.desk ?? ((await this.routeDesk(dto.subject)) as any);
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
        hasAttachment: dto.hasAttachment ?? false,
        caseId: dto.caseId,
        ownerId: dto.ownerId,
        messages: dto.body
          ? { create: [{ side: MessageSide.IN, channel: dto.channel, body: dto.body }] }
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
        include: TICKET_INCLUDE,
        orderBy: { updatedAt: 'desc' },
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

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.ticket.update({ where: { id }, data: { folder: TicketFolder.TRASH } });
    return { success: true };
  }

  /** Reply / internal note (mirrors the composer's "Send reply" / "Save note"). */
  async addMessage(id: string, authorId: string | undefined, dto: CreateMessageDto) {
    const ticket = await this.findOne(id);

    const message = await this.prisma.ticketMessage.create({
      data: {
        ticketId: id,
        authorId,
        side: dto.isNote ? MessageSide.NOTE : MessageSide.OUT,
        channel: dto.channel ?? ticket.channel,
        body: dto.body,
        isNote: dto.isNote ?? false,
      },
    });

    let folder: TicketFolder | undefined;
    if (!dto.isNote && dto.after === 'closed') folder = TicketFolder.CLOSED;

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: { folder, unread: false },
      include: TICKET_INCLUDE,
    });

    return { message, ticket: updated };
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
