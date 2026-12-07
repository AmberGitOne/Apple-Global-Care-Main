import { IsEnum, IsString } from 'class-validator';
import { Department } from '@prisma/client';

export class UpsertSlaTargetDto {
  @IsEnum(Department)
  desk!: Department;

  @IsString()
  firstReply!: string; // free-text e.g. "4 h", matches the legacy input
}
