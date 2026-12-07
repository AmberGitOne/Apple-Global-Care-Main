import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateQaReleaseDto {
  @IsOptional()
  @IsString()
  orderId?: string;

  @IsString()
  product!: string;

  @IsString()
  batch!: string;

  @IsOptional()
  @IsString()
  supplierName?: string;

  @IsOptional()
  @IsString()
  expiry?: string;

  @IsOptional()
  @IsString()
  tempReading?: string;

  @IsOptional()
  @IsBoolean()
  tempInRange?: boolean;

  @IsOptional()
  @IsString()
  handlingRange?: string;

  @IsOptional()
  @IsString()
  forWhom?: string;

  @IsOptional()
  @IsString()
  receivedBy?: string;

  @IsOptional()
  @IsString()
  signedBy?: string;
}
