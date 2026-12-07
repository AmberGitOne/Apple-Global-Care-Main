import { IsEnum, IsOptional, IsString } from 'class-validator';
import { HolidayType } from '@prisma/client';

export class CreateHolidayDto {
  @IsString()
  date!: string;

  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  office?: string;

  @IsOptional()
  @IsEnum(HolidayType)
  type?: HolidayType;
}
