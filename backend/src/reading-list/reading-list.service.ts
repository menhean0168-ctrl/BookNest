import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReadingListItemDto } from './dto/create-reading-list-item.dto.js';
import { QueryReadingListDto } from './dto/query-reading-list.dto.js';
import { UpdateReadingListItemDto } from './dto/update-reading-list-item.dto.js';

@Injectable()
export class ReadingListService {
  constructor(private readonly prisma: PrismaService) {}

  findAll({ userId }: QueryReadingListDto) {
    return this.prisma.readingListItem.findMany({
      where: userId ? { userId } : {},
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.readingListItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Reading list item ${id} not found`);
    return item;
  }

  // The same book twice for the same user -> 409 (unique userId+bookId).
  create(dto: CreateReadingListItemDto) {
    return this.prisma.readingListItem.create({ data: dto });
  }

  async update(id: number, dto: UpdateReadingListItemDto) {
    await this.findOne(id);
    return this.prisma.readingListItem.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.readingListItem.delete({ where: { id } });
  }
}
