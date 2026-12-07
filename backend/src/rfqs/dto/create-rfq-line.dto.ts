import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { RfqLineState } from '@prisma/client';

export class CreateRfqLineDto {
  @IsString()
  country!: string;

  @IsOptional()
  @IsString()
  partner?: string;

  @IsOptional()
  @IsString()
  maker?: string;

  @IsOptional()
  @IsString()
  pack?: string;

  @IsOptional()
  @IsString()
  batch?: string;

  @IsOptional()
  @IsString()
  expiry?: string;

  @IsOptional()
  @IsString()
  available?: string;

  @IsOptional()
  @IsNumber()
  landedCost?: number;

  @IsOptional()
  @IsString()
  leadDays?: string;

  @IsOptional()
  @IsString()
  rating?: string;

  @IsOptional()
  @IsString()
  flag?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsEnum(RfqLineState)
  state?: RfqLineState;

  @IsOptional()
  @IsBoolean()
  selected?: boolean;
}
