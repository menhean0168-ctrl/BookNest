import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookDto } from './dto/create-book.dto.js';
import { QueryBooksDto } from './dto/query-books.dto.js';
import { UpdateBookDto } from './dto/update-book.dto.js';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  // Without page/limit it returns everything (the M1 frontend expects a plain array).
  async findAll({ status, categoryId, q, page, limit }: QueryBooksDto) {
    const where: Prisma.BookWhereInput = {
      ...(status && { status }),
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

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) throw new NotFoundException(`Book ${id} not found`);
    return book;
  }

  // New books are "pending" unless the caller says otherwise.
  create(dto: CreateBookDto) {
    return this.prisma.book.create({ data: dto });
  }

  async update(id: number, dto: UpdateBookDto) {
    await this.findOne(id);
    return this.prisma.book.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.book.delete({ where: { id } }); // its reviews and list items cascade
  }
}
