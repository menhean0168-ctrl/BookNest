import { Injectable, NotFoundException } from '@nestjs/common';
import { assertOwner, assertOwnerOrAdmin } from '../auth/access.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { QueryReviewsDto } from './dto/query-reviews.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';

// Reviews are public, so they carry the reviewer's name (and nothing else about the user).
const withAuthor = { user: { select: { name: true } } } as const;
const flat = <T extends { user: { name: string } }>({ user, ...review }: T) => ({
  ...review,
  userName: user.name,
});

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ bookId, userId }: QueryReviewsDto) {
    const reviews = await this.prisma.review.findMany({
      where: { ...(bookId && { bookId }), ...(userId && { userId }) },
      include: withAuthor,
      orderBy: { id: 'asc' },
    });
    return reviews.map(flat);
  }

  async findOne(id: number) {
    return flat(await this.find(id));
  }

  private async find(id: number) {
    const review = await this.prisma.review.findUnique({ where: { id }, include: withAuthor });
    if (!review) throw new NotFoundException(`Review ${id} not found`);
    return review;
  }

  // userId comes from the token. A second review by the same user for the same book -> 409.
  async create(dto: CreateReviewDto, user: AuthUser) {
    const review = await this.prisma.review.create({
      data: { ...dto, userId: user.id },
      include: withAuthor,
    });
    return flat(review);
  }

  // Only the author may edit a review (not even an admin).
  async update(id: number, dto: UpdateReviewDto, user: AuthUser) {
    assertOwner(user, (await this.find(id)).userId);
    return flat(
      await this.prisma.review.update({ where: { id }, data: dto, include: withAuthor }),
    );
  }

  // The author or an admin (moderation) may delete.
  async remove(id: number, user: AuthUser) {
    assertOwnerOrAdmin(user, (await this.find(id)).userId);
    await this.prisma.review.delete({ where: { id } });
  }
}
