import { IsOptional, IsString } from 'class-validator';

export class CreatePrescriptionDto {
  @IsString()
  patientName!: string;

  @IsOptional()
  @IsString()
  dob?: string;

  @IsOptional()
  @IsString()
  mrn?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsString()
  drug!: string;

  @IsOptional()
  @IsString()
  dose?: string;

  @IsOptional()
  @IsString()
  diagnosis?: string;

  @IsOptional()
  @IsString()
  hospital?: string;

  @IsOptional()
  @IsString()
  department?: string;

  @IsOptional()
  @IsString()
  prescriber?: string;

  @IsOptional()
  @IsString()
  prescriberReg?: string;

  @IsOptional()
  @IsString()
  prescribedOn?: string;

  @IsOptional()
  @IsString()
  caseId?: string;
}
