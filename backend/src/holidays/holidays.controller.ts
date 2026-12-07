import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { CreateHolidayRequestDto } from './dto/create-holiday-request.dto';
import { HolidaysService } from './holidays.service';

@ApiTags('holidays')
@Controller('holidays')
export class HolidaysController {
  constructor(private holidaysService: HolidaysService) {}

  @Get()
  findAll() {
    return this.holidaysService.findAll();
  }

  @Post()
  createHoliday(@Body() dto: CreateHolidayDto) {
    return this.holidaysService.createHoliday(dto);
  }

  @Delete(':id')
  removeHoliday(@Param('id') id: string) {
    return this.holidaysService.removeHoliday(id);
  }

  @Get('requests')
  findRequests() {
    return this.holidaysService.findRequests();
  }

  @Post('requests')
  createRequest(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateHolidayRequestDto) {
    return this.holidaysService.createRequest(user?.name, dto);
  }

  @Patch('requests/:id/approve')
  approveRequest(@Param('id') id: string) {
    return this.holidaysService.approveRequest(id);
  }

  @Patch('requests/:id/reject')
  rejectRequest(@Param('id') id: string) {
    return this.holidaysService.rejectRequest(id);
  }
}
