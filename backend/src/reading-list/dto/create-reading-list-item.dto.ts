import { IsIn, IsInt, IsOptional, Min } from 'class-validator';

export const READING_STATUSES = ['want to read', 'read'] as const;

export class CreateReadingListItemDto {
  // Temporary: in week 8 this comes from the login token instead of the body.
  @IsInt()
  @Min(1)
  userId: number;

  @IsInt()
  @Min(1)
  bookId: number;

  @IsOptional()
  @IsIn(READING_STATUSES)
  status?: (typeof READING_STATUSES)[number];
}
