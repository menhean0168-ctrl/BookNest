import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto.js';

// Only the name can change for now; email/password changes come with login (week 8).
export class UpdateUserDto extends PartialType(PickType(CreateUserDto, ['name'] as const)) {}
