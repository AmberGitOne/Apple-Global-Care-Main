import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { TicketsService } from './tickets.service';

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  @Post()
  create(@Body() dto: CreateTicketDto) {
    return this.ticketsService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryTicketsDto) {
    return this.ticketsService.findAll(query);
  }

  @Get('folder-counts')
  folderCounts() {
    return this.ticketsService.folderCounts();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id);
  }

  @Patch('bulk')
  bulkUpdate(@Body() body: { ids: string[]; folder?: string; starred?: boolean }) {
    return this.ticketsService.bulkUpdate(body.ids, {
      folder: body.folder as any,
      starred: body.starred,
    });
  }

  @Patch(':id/open')
  open(@Param('id') id: string) {
    return this.ticketsService.open(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto) {
    return this.ticketsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.ticketsService.remove(id);
  }

  @Post(':id/messages')
  addMessage(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMessageDto,
  ) {
    return this.ticketsService.addMessage(id, user?.sub, dto);
  }

  @Post(':id/labels/:labelId')
  addLabel(@Param('id') id: string, @Param('labelId') labelId: string) {
    return this.ticketsService.addLabel(id, labelId);
  }

  @Delete(':id/labels/:labelId')
  removeLabel(@Param('id') id: string, @Param('labelId') labelId: string) {
    return this.ticketsService.removeLabel(id, labelId);
  }
}
