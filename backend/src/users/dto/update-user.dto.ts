import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';

// Password is updated through a dedicated auth/password-reset flow, not here.
export class UpdateUserDto extends PartialType(OmitType(CreateUserDto, ['password'] as const)) {}
