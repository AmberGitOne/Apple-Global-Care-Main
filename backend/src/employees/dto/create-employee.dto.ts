import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { Department, EmploymentStatus } from '@prisma/client';

export class CreateEmployeeDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsString()
  name!: string;

  @IsEnum(Department)
  department!: Department;

  @IsOptional()
  @IsString()
  dateOfJoining?: string;

  @IsOptional()
  @IsString()
  salary?: string;

  @IsOptional()
  @IsString()
  leaveBalance?: string;

  @IsOptional()
  @IsEnum(EmploymentStatus)
  status?: EmploymentStatus;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  benefits?: string[];
}
