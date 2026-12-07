import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { LeaveStatus } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateLeaveRequestDto } from './dto/create-leave-request.dto';
import { LeaveRequestsService } from './leave-requests.service';

@ApiTags('leave-requests')
@Controller('leave-requests')
export class LeaveRequestsController {
  constructor(private leaveRequestsService: LeaveRequestsService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateLeaveRequestDto) {
    return this.leaveRequestsService.create(user?.sub, dto);
  }

  @Get()
  findAll(@Query('mine') mine: string, @CurrentUser() user: AuthenticatedUser) {
    return this.leaveRequestsService.findAll(mine === 'true' ? user.sub : undefined);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.leaveRequestsService.findOne(id);
  }

  @Patch(':id/status')
  setStatus(@Param('id') id: string, @Body('status') status: LeaveStatus) {
    return this.leaveRequestsService.setStatus(id, status);
  }
}
