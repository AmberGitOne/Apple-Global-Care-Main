import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { Department, TicketChannel, TicketFolder, TicketPriority, TicketStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

// Mirrors the legacy frontend's FOLDERS / FILT state (folder tabs, channel and
// priority filter chips, unread/attachment toggles, and the search box).
export class QueryTicketsDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(TicketFolder)
  folder?: TicketFolder;

  @IsOptional()
  @IsEnum(Department)
  desk?: Department;

  @IsOptional()
  @IsEnum(TicketChannel)
  channel?: TicketChannel;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  // Deal-pipeline stage filter, backs the mailbox's "New"/"Unanswered"/
  // status dropdown. "New" maps to status=OPEN at the frontend/resource
  // layer (OPEN *is* the "brand new, nothing sent yet" stage) rather than a
  // separate backend concept.
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  unreadOnly?: boolean;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  hasAttachment?: boolean;

  @IsOptional()
  labelId?: string;
}
