import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { CommercialDocType } from '@prisma/client';
import { LineItemDto } from './line-item.dto';

export class CreateDocumentDto {
  @IsEnum(CommercialDocType)
  type!: CommercialDocType;

  // Customer name (PI) or supplier name (PO).
  @IsString()
  partyName!: string;

  @IsOptional()
  @IsString()
  partyAddress?: string;

  @IsOptional()
  @IsString()
  partyEmail?: string;

  @IsOptional()
  @IsString()
  partyGstin?: string;

  @IsOptional()
  @IsString()
  partyState?: string;

  @IsOptional()
  @IsString()
  placeOfSupply?: string;

  @IsOptional()
  @IsString()
  dueDate?: string;

  @IsOptional()
  @IsString()
  terms?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LineItemDto)
  lineItems!: LineItemDto[];

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  shipping?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  advancePaid?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  // Commercial terms block (reference layout).
  @IsOptional()
  @IsString()
  paymentTerms?: string;

  @IsOptional()
  @IsString()
  deliveryTerms?: string;

  @IsOptional()
  @IsString()
  priceBasis?: string;

  @IsOptional()
  @IsString()
  samplesTerms?: string;

  @IsOptional()
  @IsString()
  documentsOnOrder?: string;

  // Printed as a numbered list on the PDF; one term per line.
  @IsOptional()
  @IsString()
  termsAndConditions?: string;

  // Bank details printed for payment (PI) / for reference (PO).
  @IsOptional()
  @IsString()
  bankName?: string;

  @IsOptional()
  @IsString()
  bankAccount?: string;

  @IsOptional()
  @IsString()
  bankIfsc?: string;
}
