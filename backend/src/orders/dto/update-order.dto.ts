import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';
import { OrderPaymentStatus } from '@prisma/client';
import { CreateOrderDto } from './create-order.dto';

export class UpdateOrderDto extends PartialType(CreateOrderDto) {
  @IsOptional()
  @IsInt()
  stage?: number;

  @IsOptional()
  payment?: OrderPaymentStatus;

  @IsOptional()
  @IsBoolean()
  atRisk?: boolean;

  @IsOptional()
  @IsString()
  hold?: string;
}
