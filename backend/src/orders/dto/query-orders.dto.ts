import { IsInt, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class QueryOrdersDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  stage?: number;

  @IsOptional()
  coldChainOnly?: boolean;
}
