import { IsHexColor, IsString } from 'class-validator';

export class CreateLabelDto {
  @IsString()
  name!: string;

  @IsHexColor()
  colour!: string;
}
