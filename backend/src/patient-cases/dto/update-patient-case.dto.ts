import { PartialType } from '@nestjs/swagger';
import { IsInt, IsOptional } from 'class-validator';
import { CreatePatientCaseDto } from './create-patient-case.dto';

export class UpdatePatientCaseDto extends PartialType(CreatePatientCaseDto) {
  @IsOptional()
  @IsInt()
  stage?: number;
}
