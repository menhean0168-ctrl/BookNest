# BookNest API contract (M2 + M3 auth)

Base URL: `http://localhost:3000`. JSON in, JSON out. Ids are integers.
This is the specification for the NestJS API in `backend/`.

## Authentication (M3)

Passwords are stored as argon2id hashes. `POST /auth/login` (or `/auth/register`) returns a JWT (HS256, expires after 1 hour). Send it on every request that needs a login:

```
Authorization: Bearer <accessToken>
```

Every route needs a login unless its row says **public**. The user is always taken from the token, never from the body: `userId` / `suggestedById` are not accepted in request bodies (400). On each request the API reloads the user from the database, so a deleted user or a changed role takes effect immediately.

- **401** = not logged in (no token, bad token, expired token).
- **403** = logged in, but not allowed: wrong role, or the record belongs to someone else.

## Error format (all errors)

```json
{ "statusCode": 400, "error": "Bad Request", "message": ["title should not be empty"] }
```

`message` is always an array of strings. Status codes used:

| Code | Meaning |
|---|---|
| 200 | OK (read or update) |
| 201 | Created |
| 204 | Deleted, no body |
| 400 | Validation failed, unknown field, bad id, or a referenced record does not exist |
| 401 | Login required, or wrong email or password |
| 403 | Logged in, but wrong role or not the owner |
| 404 | Record not found |
| 409 | Conflict: duplicate (email, category name, one review per user per book, same book twice in a list) or category still has books |

Unknown fields in a body are rejected with 400.

## Resources

### Category

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| name | string | required, 1-50 chars, trimmed, unique |

### Book

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| title | string | required, 1-200 chars |
| author | string | required, 1-100 chars |
| categoryId | integer | required, must exist |
| description | string | optional, max 2000, default `""` |
| year | integer or null | optional, 1-2100 |
| coverUrl | string | optional, max 500, default `""` |
| status | `pending` / `approved` / `rejected` | optional, default `pending`. Readers cannot set it: their books are always `pending` |
| suggestedById | integer or null | read only. Set by the API to the logged-in user; not accepted in the body |

### Review

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| bookId | integer | required, must exist, cannot change |
| userId | integer | read only. Set by the API to the logged-in user; not accepted in the body |
| userName | string | read only. The reviewer's name, so the page does not need `GET /users` |
| rating | integer | required, 1-5 |
| text | string | optional, max 1000, default `""` |

One review per user per book (unique `userId + bookId`).

### User

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| name | string | required, 1-60 chars |
| email | string | required, valid email, lowercased, unique |
| password | string | required on register, 8-128 chars, stored as an argon2id hash, never returned |
| role | `reader` / `admin` | read only. New users are always `reader`; admins come from the seed |

### ReadingListItem

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| userId | integer | read only. Set by the API to the logged-in user |
| bookId | integer | required, must exist |
| status | `want to read` / `read` | optional, default `want to read` |

One row per user per book (unique `userId + bookId`).

## Endpoints

"Login / role" is enforced by the API (see Authentication above).

### Auth

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| POST | /auth/register | `{ name, email, password }` | 201 `{ accessToken, user }` (always role `reader`) | 400, 409 (email taken) | public |
| POST | /auth/login | `{ email, password }` | 200 `{ accessToken, user }` | 400, 401 (wrong email or password) | public |
| GET | /auth/me | none | 200 `user` | 401 | login |

There is no logout route: the token is stateless, so the frontend logs out by deleting it.

### Categories

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /categories | none | 200 list | none | public |
| GET | /categories/:id | none | 200 | 400, 404 | public |
| POST | /categories | `{ name }` | 201 | 400, 401, 403, 409 | admin |
| PATCH | /categories/:id | `{ name? }` | 200 | 400, 401, 403, 404, 409 | admin |
| DELETE | /categories/:id | none | 204 | 400, 401, 403, 404, 409 (still has books) | admin |

### Books

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /books | query: `status`, `categoryId`, `q` (title or author), `page`, `limit` (1-50). Total count in header `X-Total-Count` | 200 list | 400, 401 (anonymous asks for `pending`/`rejected`), 403 (reader asks for them) | public; everyone but an admin gets `approved` only. `status=pending` or `rejected` needs admin |
| GET | /books/:id | none | 200 | 400, 401, 403, 404 | public if approved, else admin or the suggester (401 anonymous, 403 other readers) |
| POST | /books | `{ title, author, categoryId, description?, year?, coverUrl?, status? }`. A reader's `description`, `year`, `coverUrl` and `status` are ignored: the book is saved as `pending` | 201 | 400, 401 | any logged-in user |
| PATCH | /books/:id | any of `{ title, author, categoryId, description, year, coverUrl, status }` | 200 | 400, 401, 403, 404 | admin |
| DELETE | /books/:id | none | 204 (its reviews and list items are deleted too) | 400, 401, 403, 404 | admin |

### Reviews

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /reviews | query: `bookId`, `userId` | 200 list | 400 | public |
| GET | /reviews/:id | none | 200 | 400, 404 | public |
| POST | /reviews | `{ bookId, rating, text? }` | 201 | 400, 401, 409 (already reviewed) | any logged-in user |
| PATCH | /reviews/:id | `{ rating?, text? }` | 200 | 400, 401, 403, 404 | author only (not even an admin) |
| DELETE | /reviews/:id | none | 204 | 400, 401, 403, 404 | author or admin |

### Users

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /users | query: `email` | 200 list (no passwords) | 400, 401, 403 | admin |
| GET | /users/:id | none | 200 | 400, 401, 403, 404 | self or admin (a stranger gets 403 even if the id does not exist) |
| PATCH | /users/:id | `{ name? }` (the role can never be changed here) | 200 | 400, 401, 403, 404 | self or admin |
| DELETE | /users/:id | none | 204 (one transaction: deletes their reviews and list items, keeps the books they suggested, then deletes the user) | 400, 401, 403, 404 | self or admin |

Registering moved to `POST /auth/register`.

### Reading list

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /reading-list | none | 200 list (the logged-in user's own items) | 401 | login (own list only) |
| GET | /reading-list/:id | none | 200 | 400, 401, 403, 404 | owner only (not even an admin) |
| POST | /reading-list | `{ bookId, status? }` | 201 | 400, 401, 409 (already on the list) | any logged-in user |
| PATCH | /reading-list/:id | `{ status }` | 200 | 400, 401, 403, 404 | owner only |
| DELETE | /reading-list/:id | none | 204 | 400, 401, 403, 404 | owner only |

