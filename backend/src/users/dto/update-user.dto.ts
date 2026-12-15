import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto.js';

// Only the name can change; the role is never writable through the API.
export class UpdateUserDto extends PartialType(PickType(CreateUserDto, ['name'] as const)) {}
