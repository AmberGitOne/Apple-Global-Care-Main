import { Injectable, NotFoundException } from '@nestjs/common';
import { LeaveStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';

function genCode() {
  const year = new Date().getFullYear();
  return `LV-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
}

@Injectable()
export class LeaveRequestsService {
  constructor(private prisma: PrismaService) {}

  create(requestedById: string | undefined, dto: CreateLeaveRequestDto) {
    return this.prisma.leaveRequest.create({
      data: { ...dto, code: genCode(), requestedById },
      include: { employee: true },
    });
  }

  /** mine=true filters to the requester's own applications (My Leave screen);
   *  mine=false/undefined returns everyone's (Leave Management screen), waiting
   *  requests sorted first, matching the legacy renderLeaveMgmt(). */
  findAll(requestedById?: string) {
    return this.prisma.leaveRequest.findMany({
      where: requestedById ? { requestedById } : undefined,
      include: { employee: true },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const lr = await this.prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true },
    });
    if (!lr) throw new NotFoundException(`Leave request ${id} not found`);
    return lr;
  }

  async setStatus(id: string, status: LeaveStatus) {
    await this.findOne(id);
    return this.prisma.leaveRequest.update({ where: { id }, data: { status } });
  }
}
