import { IsEnum, IsOptional, IsString } from 'class-validator';
import { DeviationSeverity } from '@prisma/client';

export class CreateDeviationDto {
  @IsOptional()
  @IsString()
  qaReleaseId?: string;

  @IsOptional()
  @IsString()
  batch?: string;

  @IsString()
  what!: string;

  @IsOptional()
  @IsEnum(DeviationSeverity)
  severity?: DeviationSeverity;
}
