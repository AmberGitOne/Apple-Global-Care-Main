import { IsBoolean, IsOptional, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class SyncGmailDto {
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  fullSync?: boolean; // if true, sync more than just recent emails

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  maxResults?: number; // max messages to fetch per sync (default 50)
}