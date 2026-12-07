import { IsEmail, IsOptional } from 'class-validator';

export class QueryUsersDto {
  @IsOptional()
  @IsEmail()
  email?: string;
}
