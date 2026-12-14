import { Injectable, NotFoundException } from '@nestjs/common';
import { assertOwner } from '../auth/access.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReadingListItemDto } from './dto/create-reading-list-item.dto.js';
import { UpdateReadingListItemDto } from './dto/update-reading-list-item.dto.js';

@Injectable()
export class ReadingListService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(user: AuthUser) {
    return this.prisma.readingListItem.findMany({
      where: { userId: user.id },
      orderBy: { id: 'asc' },
    });
  }

  // Owner only, admins included: a reading list is private.
  async findOne(id: number, user: AuthUser) {
    const item = await this.find(id);
    assertOwner(user, item.userId);
    return item;
  }

  private async find(id: number) {
    const item = await this.prisma.readingListItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Reading list item ${id} not found`);
    return item;
  }

  // userId comes from the token. The same book twice for the same user -> 409.
  create(dto: CreateReadingListItemDto, user: AuthUser) {
    return this.prisma.readingListItem.create({ data: { ...dto, userId: user.id } });
  }

  async update(id: number, dto: UpdateReadingListItemDto, user: AuthUser) {
    assertOwner(user, (await this.find(id)).userId);
    return this.prisma.readingListItem.update({ where: { id }, data: dto });
  }

  async remove(id: number, user: AuthUser) {
    assertOwner(user, (await this.find(id)).userId);
    await this.prisma.readingListItem.delete({ where: { id } });
  }
}
