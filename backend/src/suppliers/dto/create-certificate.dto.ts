import { IsOptional, IsString } from 'class-validator';

export class CreateCertificateDto {
  @IsString()
  type!: string;

  @IsOptional()
  @IsString()
  number?: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsString()
  issuedOn?: string;

  @IsOptional()
  @IsString()
  expiresOn?: string;
}
