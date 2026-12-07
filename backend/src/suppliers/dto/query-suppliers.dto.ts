import { IsEnum, IsOptional, IsString } from 'class-validator';
import { SupplierStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

// Mirrors the legacy SUPF filter state: q, status, cat, country, cert.
export class QuerySuppliersDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(SupplierStatus)
  status?: SupplierStatus;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  country?: string;
}
