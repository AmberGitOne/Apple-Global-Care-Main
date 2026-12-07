import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateNotificationDto) {
    return this.prisma.notification.create({ data: dto });
  }

  /** Mirrors the legacy renderNotes(): newest 12, with an unread count for the badge. */
  async findForUser(userId: string) {
    const [items, unread] = await this.prisma.$transaction([
      this.prisma.notification.findMany({
        where: { OR: [{ userId }, { userId: null }] },
        orderBy: { createdAt: 'desc' },
        take: 12,
      }),
      this.prisma.notification.count({
        where: { OR: [{ userId }, { userId: null }], read: false },
      }),
    ]);
    return { items, unread };
  }

  async markRead(id: string) {
    return this.prisma.notification.update({ where: { id }, data: { read: true } });
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { OR: [{ userId }, { userId: null }], read: false },
      data: { read: true },
    });
    return { success: true };
  }
}
