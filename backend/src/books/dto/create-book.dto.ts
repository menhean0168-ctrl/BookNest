import { BookStatus } from '../../generated/prisma/enums.js';
import { Transform } from 'class-transformer';
import {
  IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateBookDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  author: string;

  @IsInt()
  @Min(1)
  categoryId: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2100)
  year?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverUrl?: string;

  @IsOptional()
  @IsEnum(BookStatus)
  status?: BookStatus;

  // Temporary: in week 8 this comes from the login token instead of the body.
  @IsOptional()
  @IsInt()
  @Min(1)
  suggestedById?: number | null;
}
