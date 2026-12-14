import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { BooksModule } from './books/books.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ReadingListModule } from './reading-list/reading-list.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CategoriesModule,
    BooksModule,
    ReviewsModule,
    UsersModule,
    ReadingListModule,
  ],
})
export class AppModule {}
