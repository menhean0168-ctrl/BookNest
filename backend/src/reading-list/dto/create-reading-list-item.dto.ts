import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export const READING_STATUSES = ['want to read', 'read'] as const;

export class CreateReadingListItemDto {
  @IsInt()
  @Min(1)
  bookId: number;

  @IsOptional()
  @IsIn(READING_STATUSES)
  status?: (typeof READING_STATUSES)[number];
}
