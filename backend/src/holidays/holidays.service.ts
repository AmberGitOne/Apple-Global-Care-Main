import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { CreateHolidayRequestDto } from './dto/create-holiday-request.dto';

@Injectable()
export class HolidaysService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.holiday.findMany({ orderBy: { date: 'asc' } });
  }

  findRequests() {
    return this.prisma.holidayRequest.findMany({ orderBy: { createdAt: 'desc' } });
  }

  createRequest(by: string | undefined, dto: CreateHolidayRequestDto) {
    return this.prisma.holidayRequest.create({ data: { ...dto, by } });
  }

  /** Admin approves a pending HR request: applies it to the real calendar. */
  async approveRequest(id: string) {
    const request = await this.prisma.holidayRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(`Holiday request ${id} not found`);

    if (request.action === 'ADD' && request.date && request.name) {
      await this.prisma.holiday.create({
        data: {
          date: request.date,
          name: request.name,
          office: request.office,
          type: request.type ?? 'NATIONAL',
          approvedNote: `approved ${new Date().toISOString().slice(0, 10)}`,
        },
      });
    }

    await this.prisma.holidayRequest.delete({ where: { id } });
    return { success: true };
  }

  async rejectRequest(id: string) {
    await this.prisma.holidayRequest.delete({ where: { id } }).catch(() => undefined);
    return { success: true };
  }

  async createHoliday(dto: CreateHolidayDto) {
    return this.prisma.holiday.create({ data: dto });
  }

  async removeHoliday(id: string) {
    const holiday = await this.prisma.holiday.findUnique({ where: { id } });
    if (!holiday) throw new NotFoundException(`Holiday ${id} not found`);
    await this.prisma.holiday.delete({ where: { id } });
    return { success: true };
  }
}
