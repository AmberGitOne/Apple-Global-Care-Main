import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Department, LeaveType } from '@prisma/client';

export class CreateLeaveRequestDto {
  @IsOptional()
  @IsString()
  employeeId?: string;

  @IsOptional()
  @IsEnum(Department)
  department?: Department;

  @IsOptional()
  @IsEnum(LeaveType)
  type?: LeaveType;

  @IsString()
  fromDate!: string;

  @IsString()
  toDate!: string;

  @IsOptional()
  @IsString()
  days?: string;

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  cover?: string;
}
