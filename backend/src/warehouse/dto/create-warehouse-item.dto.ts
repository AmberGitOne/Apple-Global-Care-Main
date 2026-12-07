import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateWarehouseItemDto {
  @IsOptional()
  @IsString()
  orderId?: string;

  @IsOptional()
  @IsString()
  patientName?: string;

  @IsString()
  drug!: string;

  @IsOptional()
  @IsString()
  batch?: string;

  @IsOptional()
  @IsString()
  expiry?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  quantity?: string;

  @IsOptional()
  @IsString()
  fefoCheck?: string;

  @IsOptional()
  @IsBoolean()
  coldChain?: boolean;
}
