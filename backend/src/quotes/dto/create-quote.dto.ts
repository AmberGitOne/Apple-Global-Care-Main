import { IsOptional, IsString } from 'class-validator';

export class CreateQuoteDto {
  @IsOptional()
  @IsString()
  patientName?: string;

  @IsOptional()
  @IsString()
  drug?: string;

  @IsOptional()
  @IsString()
  caseId?: string;
}
