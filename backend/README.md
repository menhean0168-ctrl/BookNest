# BookNest API (M2)

NestJS + Prisma 7 + PostgreSQL (in Docker). One module per resource: `categories`, `books`, `reviews`, `users`, `reading-list`.

Docs: [`../docs/api-contract.md`](../docs/api-contract.md) and [`../docs/erd.md`](../docs/erd.md).

## Start the database, migrate, seed, run

You need Node 22+ and Docker.

```sh
cd backend
cp .env.example .env     # on Windows: copy .env.example .env
npm install              # also runs `prisma generate`
npm run db:up            # PostgreSQL in Docker on localhost:5432
npm run migrate -- --name init   # creates the tables (prisma migrate dev)
npm run seed             # realistic data; safe to run again (it resets the tables)
npm run start:dev        # API at http://localhost:3000
```

Try it with `requests.http` (VS Code REST Client). Demo logins from the seed (login itself comes in week 8):
`admin@example.com` / `admin12345` and `dara@example.com` / `reader12345`.

Other commands:

```sh
npm run db:studio        # browse the data in the browser
npm run db:down          # stop the database (data is kept in the Docker volume)
npx prisma migrate reset # drop everything, re-apply migrations, re-seed
```

If port 5432 is already used on your machine, change the left side of `5432:5432` in `docker-compose.yml` and the port in `DATABASE_URL`.

## Transaction

`DELETE /users/:id` runs four writes in one `prisma.$transaction`: delete the user's reviews, delete their reading list items, set `suggestedById = null` on the books they suggested, delete the user. If any step fails nothing changes.

## Why 1-N and N-N

**Category to Book is 1-N.** In BookNest a book has exactly one category (the suggest form has one category dropdown), and a category holds many books. One foreign key `Book.categoryId` is enough, and it makes the rule "a category that still has books cannot be deleted" a simple check. N-N would need a middle table and a multi-select in the form, and I do not need books in several categories.

**User to Book through the reading list is N-N.** One user keeps many books on their list, and one book is on many users' lists. A single foreign key cannot hold that, so `ReadingListItem` sits in the middle with two foreign keys. It also carries its own data (`status`: want to read / read), and a unique `(userId, bookId)` pair stops the same book being added twice. Reviews work the same way (N-N with `rating` and `text`).

## Decisions and limits

- `userId` and `suggestedById` come from the request body for now. In week 8 they will come from the login token, and the roles in the contract will be enforced.
- The rating range (1-5) is checked by validation, not by a database constraint.
- `GET /books` returns a plain array like json-server did. Pagination is optional (`page`, `limit`) and the total is in the `X-Total-Count` header.
- `GET /reading-list` replaces json-server's `/readingList`.
