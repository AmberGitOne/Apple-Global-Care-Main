import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { TicketChannel } from '@prisma/client';

export class CreateMessageDto {
  @IsString()
  body!: string;

  @IsOptional()
  @IsBoolean()
  isNote?: boolean;

  @IsOptional()
  @IsEnum(TicketChannel)
  channel?: TicketChannel;

  // "closed" | "waiting" | undefined — matches the legacy td-after select,
  // applied to the ticket's folder/status once the reply is sent.
  @IsOptional()
  @IsString()
  after?: string;
}
