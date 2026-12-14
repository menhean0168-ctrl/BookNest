import { Injectable, NotFoundException } from '@nestjs/common';
import { assertOwnerOrAdmin } from '../auth/access.js';
import { type AuthUser, publicUserFields } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll({ email }: QueryUsersDto) {
    return this.prisma.user.findMany({
      where: email ? { email: email.toLowerCase() } : {},
      select: publicUserFields,
      orderBy: { id: 'asc' },
    });
  }

  // Ownership is checked before the lookup, so a stranger gets 403 whether or not the id exists.
  async findOne(id: number, current: AuthUser) {
    assertOwnerOrAdmin(current, id);
    return this.find(id);
  }

  private async find(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicUserFields });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async update(id: number, dto: UpdateUserDto, current: AuthUser) {
    assertOwnerOrAdmin(current, id);
    await this.find(id);
    return this.prisma.user.update({ where: { id }, data: dto, select: publicUserFields });
  }

  // Four writes that must all succeed or none: a user's reviews and list items
  // are deleted, the books they suggested are kept (suggestedById -> null),
  // then the user itself. If any step fails, nothing is changed.
  async remove(id: number, current: AuthUser) {
    assertOwnerOrAdmin(current, id);
    await this.find(id);
    await this.prisma.$transaction([
      this.prisma.review.deleteMany({ where: { userId: id } }),
      this.prisma.readingListItem.deleteMany({ where: { userId: id } }),
      this.prisma.book.updateMany({
        where: { suggestedById: id },
        data: { suggestedById: null },
      }),
      this.prisma.user.delete({ where: { id } }),
    ]);
  }
}
