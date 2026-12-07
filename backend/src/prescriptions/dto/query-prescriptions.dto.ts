import { IsOptional, IsString } from 'class-validator';
import { PrescriptionStatus } from '@prisma/client';

// Mirrors the legacy verification queue filter chips: All / Mine / Past SLA /
// With the prescriber.
export class QueryPrescriptionsDto {
  @IsOptional()
  @IsString()
  status?: PrescriptionStatus;

  @IsOptional()
  slaOnly?: boolean;

  @IsOptional()
  mineOnly?: boolean;
}
