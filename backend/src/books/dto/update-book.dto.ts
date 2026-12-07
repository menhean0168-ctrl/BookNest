import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateBookDto } from './create-book.dto.js';

export class UpdateBookDto extends PartialType(
  OmitType(CreateBookDto, ['suggestedById'] as const),
) {}
