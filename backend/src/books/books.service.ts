import {
  ForbiddenException, Injectable, NotFoundException, UnauthorizedException,
} from '@nestjs/common';
import { isAdmin } from '../auth/access.js';
import type { AuthUser } from '../auth/auth.types.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { QueryBooksDto } from './dto/query-books.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  // Without page/limit it returns everything (the M1 frontend expects a plain array).
  // Visitors and readers only ever get approved books; asking for another status is refused.
  async findAll({ status, categoryId, q, page, limit }: QueryBooksDto, user?: AuthUser) {
    if (!isAdmin(user) && status && status !== 'approved') {
      throw user
        ? new ForbiddenException('Only admins can list pending or rejected books')
        : new UnauthorizedException('Login required');
    }
    const where: Prisma.BookWhereInput = {
      ...(isAdmin(user) ? status && { status } : { status: 'approved' }),
      ...(categoryId && { categoryId }),
      ...(q && {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { author: { contains: q, mode: 'insensitive' } },
        ],
      }),
    };
    const paginate = page !== undefined || limit !== undefined;
    const take = limit ?? 10;
    const [books, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        orderBy: { id: 'asc' },
        ...(paginate && { take, skip: ((page ?? 1) - 1) * take }),
      }),
      this.prisma.book.count({ where }),
    ]);
    return { books, total };
  }

  private async find(id: number) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) throw new NotFoundException(`Book ${id} not found`);
    return book;
  }

  // Approved books are public; pending and rejected ones are for admins and the person who suggested them.
  async findOne(id: number, user?: AuthUser) {
    const book = await this.find(id);
    if (book.status === 'approved') return book;
    if (!user) throw new UnauthorizedException('Login required');
    if (!isAdmin(user) && book.suggestedById !== user.id) {
      throw new ForbiddenException('This book is not public yet');
    }
    return book;
  }

  // suggestedById always comes from the token. A reader can only send title, author and
  // category (the suggestion form); the book is always "pending". Admins may set every field.
  create(dto: CreateBookDto, user: AuthUser) {
    if (isAdmin(user)) {
      return this.prisma.book.create({ data: { ...dto, suggestedById: user.id } });
    }
    const { title, author, categoryId } = dto;
    return this.prisma.book.create({
      data: { title, author, categoryId, status: 'pending', suggestedById: user.id },
    });
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.find(id);
    return this.prisma.book.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.find(id);
    await this.prisma.book.delete({ where: { id } }); // its reviews and list items cascade
  }
}
