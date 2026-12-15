import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  // Start clean so `npm run seed` can be run again; RESTART IDENTITY resets ids to 1.
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "ReadingListItem", "Review", "Book", "Category", "User" RESTART IDENTITY CASCADE',
  );

  // Same order as the M1 db.json: Dara is id 1, Admin is id 2.
  const hash = (password: string) => argon2.hash(password);
  const dara = await prisma.user.create({
    data: { name: 'Dara', email: 'dara@example.com', passwordHash: await hash('reader12345') },
  });
  const adminUser = await prisma.user.create({
    data: { name: 'Admin', email: 'admin@example.com', role: 'admin', passwordHash: await hash('admin12345') },
  });
  const sokha = await prisma.user.create({
    data: { name: 'Sokha', email: 'sokha@example.com', passwordHash: await hash('reader12345') },
  });

  const [fiction, science, history, manga] = await Promise.all(
    ['Fiction', 'Science', 'History', 'Manga'].map((name) =>
      prisma.category.create({ data: { name } }),
    ),
  );

  const book = (
    title: string, author: string, categoryId: number, description: string,
    year: number | null, status: 'approved' | 'pending' | 'rejected', suggestedById?: number,
  ) => prisma.book.create({
    data: { title, author, categoryId, description, year, status, suggestedById },
  });

  const alchemist = await book('The Alchemist', 'Paulo Coelho', fiction.id,
    'A shepherd travels in search of treasure and finds his purpose.', 1988, 'approved');
  const hawking = await book('A Brief History of Time', 'Stephen Hawking', science.id,
    'An introduction to cosmology for general readers.', 1988, 'approved');
  const khmer = await book('First They Killed My Father', 'Loung Ung', history.id,
    'A memoir of surviving the Khmer Rouge years.', 2000, 'approved');
  const sapiens = await book('Sapiens', 'Yuval Noah Harari', history.id,
    'A short history of humankind, from foragers to the present.', 2011, 'approved', dara.id);
  const gene = await book('The Selfish Gene', 'Richard Dawkins', science.id,
    'Evolution seen from the point of view of the gene.', 1976, 'approved');
  await book('Norwegian Wood', 'Haruki Murakami', fiction.id,
    'A quiet novel about love and loss in 1960s Tokyo.', 1987, 'approved', sokha.id);
  await book('Berserk', 'Kentaro Miura', manga.id, '', null, 'pending', dara.id);
  await book('Cosmos', 'Carl Sagan', science.id, '', null, 'pending', sokha.id);
  await book('Some Spam Title', 'Unknown', fiction.id, '', null, 'rejected', sokha.id);

  await prisma.review.createMany({
    data: [
      { bookId: alchemist.id, userId: dara.id, rating: 5, text: 'Short and inspiring.' },
      { bookId: alchemist.id, userId: adminUser.id, rating: 4, text: '' },
      { bookId: hawking.id, userId: dara.id, rating: 4, text: 'Hard in places, but worth it.' },
      { bookId: khmer.id, userId: sokha.id, rating: 5, text: 'Heavy but important. Read it in two days.' },
      { bookId: sapiens.id, userId: sokha.id, rating: 3, text: 'Great first half, weaker ending.' },
      { bookId: gene.id, userId: dara.id, rating: 5, text: '' },
    ],
  });

  await prisma.readingListItem.createMany({
    data: [
      { userId: dara.id, bookId: hawking.id, status: 'want to read' },
      { userId: dara.id, bookId: alchemist.id, status: 'read' },
      { userId: sokha.id, bookId: gene.id, status: 'want to read' },
      { userId: sokha.id, bookId: khmer.id, status: 'read' },
    ],
  });

  console.log('Seeded: 3 users, 4 categories, 9 books, 6 reviews, 4 reading list items');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
