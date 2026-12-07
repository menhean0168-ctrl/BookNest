# BookNest API contract (M2)

Base URL: `http://localhost:3000`. JSON in, JSON out. Ids are integers.
This is the specification for the NestJS API in `backend/`. The field names match `frontend/db.json` from M1.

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
| status | `pending` / `approved` / `rejected` | optional, default `pending` |
| suggestedById | integer or null | optional, must exist (comes from the login token in week 8) |

### Review

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| bookId | integer | required, must exist, cannot change |
| userId | integer | required, must exist, cannot change (comes from the login token in week 8) |
| rating | integer | required, 1-5 |
| text | string | optional, max 1000, default `""` |

One review per user per book (unique `userId + bookId`).

### User

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| name | string | required, 1-60 chars |
| email | string | required, valid email, lowercased, unique |
| password | string | required on create, 8-72 chars, stored as a bcrypt hash, never returned |
| role | `reader` / `admin` | read only. New users are always `reader`; admins come from the seed |

### ReadingListItem

| Field | Type | Rules |
|---|---|---|
| id | integer | generated |
| userId | integer | required, must exist |
| bookId | integer | required, must exist |
| status | `want to read` / `read` | optional, default `want to read` |

One row per user per book (unique `userId + bookId`).

## Endpoints

"Login / role" is the plan for week 8. In M2 nothing is protected yet.

### Categories

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /categories | none | 200 list | none | public |
| GET | /categories/:id | none | 200 | 400, 404 | public |
| POST | /categories | `{ name }` | 201 | 400, 409 | admin |
| PATCH | /categories/:id | `{ name? }` | 200 | 400, 404, 409 | admin |
| DELETE | /categories/:id | none | 204 | 400, 404, 409 (still has books) | admin |

### Books

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /books | query: `status`, `categoryId`, `q` (title or author), `page`, `limit` (1-50). Total count in header `X-Total-Count` | 200 list | 400 | public sees `approved` only; `pending` and `rejected` need admin |
| GET | /books/:id | none | 200 | 400, 404 | public if approved, else admin or the suggester |
| POST | /books | `{ title, author, categoryId, description?, year?, coverUrl?, status?, suggestedById? }` | 201 | 400 | reader (login) |
| PATCH | /books/:id | any of `{ title, author, categoryId, description, year, coverUrl, status }` | 200 | 400, 404 | admin |
| DELETE | /books/:id | none | 204 (its reviews and list items are deleted too) | 400, 404 | admin |

### Reviews

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /reviews | query: `bookId`, `userId` | 200 list | 400 | public |
| GET | /reviews/:id | none | 200 | 400, 404 | public |
| POST | /reviews | `{ bookId, userId, rating, text? }` | 201 | 400, 409 (already reviewed) | reader (login) |
| PATCH | /reviews/:id | `{ rating?, text? }` | 200 | 400, 404 | owner only |
| DELETE | /reviews/:id | none | 204 | 400, 404 | owner or admin |

### Users

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /users | query: `email` | 200 list (no passwords) | 400 | admin |
| GET | /users/:id | none | 200 | 400, 404 | self or admin |
| POST | /users | `{ name, email, password }` | 201 | 400, 409 (email taken) | public (register) |
| PATCH | /users/:id | `{ name? }` | 200 | 400, 404 | self or admin |
| DELETE | /users/:id | none | 204 (one transaction: deletes their reviews and list items, keeps the books they suggested, then deletes the user) | 400, 404 | self or admin |

### Reading list

| Method | Path | Body | Success | Errors | Login / role |
|---|---|---|---|---|---|
| GET | /reading-list | query: `userId` | 200 list | 400 | owner only |
| GET | /reading-list/:id | none | 200 | 400, 404 | owner only |
| POST | /reading-list | `{ userId, bookId, status? }` | 201 | 400, 409 (already on the list) | reader (login) |
| PATCH | /reading-list/:id | `{ status }` | 200 | 400, 404 | owner only |
| DELETE | /reading-list/:id | none | 204 | 400, 404 | owner only |

Note: json-server used `/readingList`; the real API uses `/reading-list`. Update `frontend/src/api/readingList.ts` when the frontend switches to this API.
