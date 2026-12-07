import { IsOptional, IsString } from 'class-validator';

export class CreatePatientCaseDto {
  @IsString()
  patientName!: string;

  @IsString()
  drug!: string;

  @IsOptional()
  @IsString()
  destination?: string;

  @IsOptional()
  @IsString()
  managerId?: string;
}
