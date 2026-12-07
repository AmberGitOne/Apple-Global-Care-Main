import { IsOptional, IsString } from 'class-validator';

export class AddTimelineEntryDto {
  @IsString()
  kind!: string; // "order" | "ticket" | "payment" | "quote"

  @IsOptional()
  @IsString()
  colour?: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  tag?: string;

  @IsOptional()
  @IsString()
  detail?: string;
}
