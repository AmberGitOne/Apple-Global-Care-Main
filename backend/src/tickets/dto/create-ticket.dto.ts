import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Department, TicketChannel, TicketPriority } from '@prisma/client';

export class CreateTicketDto {
  @IsString()
  fromName!: string;

  @IsOptional()
  @IsString()
  fromKind?: string;

  @IsString()
  subject!: string;

  @IsOptional()
  @IsString()
  preview?: string;

  @IsEnum(TicketChannel)
  channel!: TicketChannel;

  @IsOptional()
  @IsEnum(Department)
  desk?: Department;

  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @IsOptional()
  @IsBoolean()
  hasAttachment?: boolean;

  @IsOptional()
  @IsString()
  caseId?: string;

  @IsOptional()
  @IsString()
  ownerId?: string;

  // Initial message body — opens the thread immediately.
  @IsOptional()
  @IsString()
  body?: string;
}
