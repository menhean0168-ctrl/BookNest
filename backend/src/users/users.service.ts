import { Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { QueryUsersDto } from './dto/query-users.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

// Never send passwordHash back to the client.
const publicFields = { id: true, name: true, email: true, role: true } as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll({ email }: QueryUsersDto) {
    return this.prisma.user.findMany({
      where: email ? { email: email.toLowerCase() } : {},
      select: publicFields,
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id }, select: publicFields });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  // Registration: always a "reader". Admins are created in the seed.
  async create({ name, email, password }: CreateUserDto) {
    const passwordHash = await bcrypt.hash(password, 10);
    return this.prisma.user.create({
      data: { name, email, passwordHash },
      select: publicFields,
    });
  }

  async update(id: number, dto: UpdateUserDto) {
    await this.findOne(id);
    return this.prisma.user.update({ where: { id }, data: dto, select: publicFields });
  }

  // Four writes that must all succeed or none: a user's reviews and list items
  // are deleted, the books they suggested are kept (suggestedById -> null),
  // then the user itself. If any step fails, nothing is changed.
  async remove(id: number) {
    await this.findOne(id);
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
