import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

// One row of the PI/PO item table. Kept as a plain nested class (not a
// separate Prisma model) — see CommercialDocument.lineItems in schema.prisma
// for why these are stored as JSON rather than their own table.
export class LineItemDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  hsnSac?: string;

  @IsNumber()
  @Min(0)
  quantity!: number;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsNumber()
  @Min(0)
  pricePerUnit!: number;

  @IsOptional()
  @IsString()
  pack?: string;

  @IsOptional()
  @IsString()
  leadTime?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  gstRate?: number;
}
