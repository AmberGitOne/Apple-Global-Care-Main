import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { CustomerAccountStatus, LicenceStatus } from '@prisma/client';

export class CreateCustomerAccountDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  creditLimit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  exposure?: number;

  @IsOptional()
  @IsString()
  terms?: string;

  @IsOptional()
  @IsEnum(LicenceStatus)
  licenceStatus?: LicenceStatus;

  @IsOptional()
  @IsEnum(CustomerAccountStatus)
  status?: CustomerAccountStatus;

  @IsOptional()
  @IsString()
  ownerId?: string;
}
