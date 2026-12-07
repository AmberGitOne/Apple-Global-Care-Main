import { PartialType, OmitType } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { TicketFolder } from '@prisma/client';
import { CreateTicketDto } from './create-ticket.dto';

export class UpdateTicketDto extends PartialType(OmitType(CreateTicketDto, ['body'] as const)) {
  @IsOptional()
  @IsEnum(TicketFolder)
  folder?: TicketFolder;

  @IsOptional()
  @IsBoolean()
  unread?: boolean;

  @IsOptional()
  @IsBoolean()
  starred?: boolean;

  @IsOptional()
  @IsString()
  escalatedTo?: string;
}
