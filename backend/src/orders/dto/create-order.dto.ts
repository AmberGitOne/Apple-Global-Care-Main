import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateOrderDto {
  @IsString()
  drug!: string;

  @IsString()
  customerName!: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsBoolean()
  coldChain?: boolean;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  ownerName?: string;

  @IsOptional()
  @IsString()
  value?: string;

  @IsOptional()
  @IsString()
  caseId?: string;
}
