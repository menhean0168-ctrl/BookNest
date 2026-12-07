import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { QueryReviewsDto } from './dto/query-reviews.dto.js';
import { UpdateReviewDto } from './dto/update-review.dto.js';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll({ bookId, userId }: QueryReviewsDto) {
    return this.prisma.review.findMany({
      where: { ...(bookId && { bookId }), ...(userId && { userId }) },
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException(`Review ${id} not found`);
    return review;
  }

  // A second review by the same user for the same book -> 409 (unique userId+bookId).
  create(dto: CreateReviewDto) {
    return this.prisma.review.create({ data: dto });
  }

  async update(id: number, dto: UpdateReviewDto) {
    await this.findOne(id);
    return this.prisma.review.update({ where: { id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.review.delete({ where: { id } });
  }
}
