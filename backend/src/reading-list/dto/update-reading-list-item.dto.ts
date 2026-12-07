import { IsIn } from 'class-validator';
import { READING_STATUSES } from './create-reading-list-item.dto.js';

export class UpdateReadingListItemDto {
  @IsIn(READING_STATUSES)
  status: (typeof READING_STATUSES)[number];
}
