import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateTicketStatusDto } from '../email/dto/update-ticket-status.dto';
import { TicketsService, type UploadedFileLike } from './tickets.service';

// 10 MB per file, 5 files per request — generous enough for the documents/
// photos a support/sales conversation attaches, while keeping each upload
// comfortably inside Postgres's row-size limits (files are stored as Bytea —
// see prisma/schema.prisma's TicketAttachment model) and Supabase's pooled
// connection throughput.
const ATTACHMENT_LIMITS = { fileSize: 10 * 1024 * 1024, files: 5 };

@ApiTags('tickets')
@Controller('tickets')
export class TicketsController {
  constructor(private ticketsService: TicketsService) {}

  // AnyFilesInterceptor (not FilesInterceptor('files')) because the compose
  // form is submitted as multipart/form-data when attachments are present —
  // class-validator's whitelist:true (see main.ts) only inspects the
  // non-file text fields NestJS's multipart parsing exposes on `dto`, so the
  // file parts don't need declaring on CreateTicketDto itself.
  @Post()
  @UseInterceptors(AnyFilesInterceptor({ limits: ATTACHMENT_LIMITS }))
  create(@Body() dto: CreateTicketDto, @UploadedFiles() files: UploadedFileLike[] = []) {
    return this.ticketsService.create(dto, files);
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

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTicketStatusDto) {
    return this.ticketsService.updateStatus(id, dto.status);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.ticketsService.remove(id);
  }

  @Patch(':id/restore')
  restore(@Param('id') id: string) {
    return this.ticketsService.restore(id);
  }

  @Delete(':id/purge')
  purge(@Param('id') id: string) {
    return this.ticketsService.purge(id);
  }

  @Post(':id/messages')
  @UseInterceptors(AnyFilesInterceptor({ limits: ATTACHMENT_LIMITS }))
  addMessage(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMessageDto,
    @UploadedFiles() files: UploadedFileLike[] = [],
  ) {
    return this.ticketsService.addMessage(id, user?.sub, dto, files);
  }

  // Streams the raw file bytes directly — bypasses the global
  // TransformInterceptor's { data, meta } JSON envelope since this response
  // body is binary, not JSON (same pattern as documents.controller.ts's PDF
  // download route).
  @Get(':id/attachments/:attachmentId')
  async downloadAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Res() res: Response,
  ) {
    const attachment = await this.ticketsService.getAttachment(id, attachmentId);
    res.set({
      'Content-Type': attachment.mimeType,
      'Content-Disposition': `inline; filename="${attachment.filename}"`,
      'Content-Length': attachment.size,
    });
    res.end(attachment.data);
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
