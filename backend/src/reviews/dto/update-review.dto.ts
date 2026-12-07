import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateReviewDto } from './create-review.dto.js';

export class UpdateReviewDto extends PartialType(
  PickType(CreateReviewDto, ['rating', 'text'] as const),
) {}
