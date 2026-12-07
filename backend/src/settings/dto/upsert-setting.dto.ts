import { IsString } from 'class-validator';

export class UpsertSettingDto {
  @IsString()
  key!: string; // e.g. "marginFloor"

  @IsString()
  value!: string;
}
