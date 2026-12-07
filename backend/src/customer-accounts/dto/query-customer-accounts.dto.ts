import { IsEnum, IsOptional, IsString } from 'class-validator';
import { CustomerAccountStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

// Mirrors the legacy Customers screen's filters: q (search), status, type, country.
export class QueryCustomerAccountsDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(CustomerAccountStatus)
  status?: CustomerAccountStatus;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  country?: string;
}
