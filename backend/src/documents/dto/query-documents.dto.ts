import { IsEnum, IsOptional } from 'class-validator';
import { CommercialDocType, CommercialDocStatus } from '@prisma/client';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryDocumentsDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(CommercialDocType)
  type?: CommercialDocType;

  @IsOptional()
  @IsEnum(CommercialDocStatus)
  status?: CommercialDocStatus;
}
