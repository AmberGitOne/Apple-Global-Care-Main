import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateQuoteOptionDto {
  @IsString()
  key!: string; // A, B, C

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  origin?: string;

  @IsOptional()
  @IsString()
  leadDays?: string;

  @IsOptional()
  @IsNumber()
  landedCost?: number;

  @IsOptional()
  @IsNumber()
  fee?: number;

  @IsOptional()
  @IsBoolean()
  shown?: boolean;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
