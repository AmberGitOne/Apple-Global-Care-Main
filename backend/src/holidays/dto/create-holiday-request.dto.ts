import { IsEnum, IsOptional, IsString } from 'class-validator';
import { HolidayRequestAction, HolidayType } from '@prisma/client';

// Mirrors the legacy holreq entries: HR proposes an add/edit/remove, Admin approves.
export class CreateHolidayRequestDto {
  @IsEnum(HolidayRequestAction)
  action!: HolidayRequestAction;

  @IsOptional()
  @IsString()
  date?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  office?: string;

  @IsOptional()
  @IsEnum(HolidayType)
  type?: HolidayType;
}
