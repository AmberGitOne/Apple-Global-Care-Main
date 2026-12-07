import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Department } from '@prisma/client';

export class CreateRoutingRuleDto {
  @IsString()
  keywords!: string; // pipe-separated e.g. "invoice|payment|credit|receipt"

  @IsEnum(Department)
  desk!: Department;

  @IsOptional()
  position?: number;
}
