import { IsOptional, IsString } from 'class-validator';

export class CreateShipmentDto {
  @IsOptional()
  @IsString()
  orderId?: string;

  @IsOptional()
  @IsString()
  origin?: string;

  @IsOptional()
  @IsString()
  destination?: string;

  @IsOptional()
  @IsString()
  loggerCode?: string;
}
