# BookNest security notes (M3)

Checked against the running app (`backend/requests.http` has a request for every 401 / 403 below).
This list follows the usual web-app security checklist. Compare it with your week 9 handout / `AUDIT.md` and add any item that is missing there.

## Checklist

| # | Check | Result |
|---|---|---|
| 1 | Passwords are hashed, never stored or returned | **Fixed / OK.** argon2id with a random salt (`AuthService.register`). Every user response selects only `id, name, email, role`. |
| 2 | Login does not reveal which part was wrong | **OK.** Wrong email and wrong password both give `401 Wrong email or password`. A dummy hash is verified for unknown emails so the response time is similar. |
| 3 | Every route needs a login unless marked public | **OK.** `JwtAuthGuard` is global (default deny). Only `/auth/register`, `/auth/login`, `GET /categories*`, `GET /books*`, `GET /reviews*` are `@Public()`. |
| 4 | Role checks on the API (not only in the UI) | **OK.** `@Roles('admin')` on category writes, book update/delete, `GET /users`. A reader gets 403. |
| 5 | Ownership checks (no IDOR) | **OK.** Services call `assertOwner` / `assertOwnerOrAdmin`: reviews (edit = author only, delete = author or admin), reading list (owner only), users (self or admin). A stranger gets 403, also for ids that do not exist. |
| 6 | The client cannot choose who it is (mass assignment) | **OK.** `userId` and `suggestedById` come from the token. `whitelist` + `forbidNonWhitelisted` reject `role`, `userId`, `suggestedById` in a body with 400. A reader's new book is always `pending`. |
| 7 | JWT settings | **OK.** Secret from `JWT_SECRET` (the API will not start without 32+ characters), algorithm pinned to HS256 (an `alg: none` token is rejected), expires after 1 hour. |
| 8 | Hidden data stays hidden | **OK.** Pending/rejected books: anonymous gets 401, other readers 403; the list endpoint only returns `approved` to non-admins. Review author names are sent without emails (`GET /users` is admin only). |
| 9 | Input validation / injection | **OK.** `class-validator` on every body and query, ids parsed with `ParseIntPipe`, Prisma uses parameterised queries and there is no raw SQL in `src/`. |
| 10 | XSS in the frontend | **OK.** Vue escapes all text. No `v-html` / `innerHTML` anywhere in `frontend/src`. |
| 11 | CORS | **OK.** Only `http://localhost:5173` is allowed. |
| 12 | Errors do not leak internals | **OK.** One exception filter; unknown errors become `500 Internal server error`, details only in the server log. |
| 13 | Secrets are not in git | **OK.** `.env` is git-ignored. `.env.example` has a placeholder that is too short to be accepted. |

## Findings not fixed (listed)

1. **No rate limiting on `POST /auth/login`.** Someone can try passwords as fast as the server answers. Fix later with `@nestjs/throttler` (e.g. 5 tries per minute per IP).
2. **Tokens cannot be revoked.** Logout only deletes the token in the browser; a stolen token works until it expires (1 hour). Deleting the user does stop it at once, because the API re-reads the user on every request. A refresh-token flow would fix this.
3. **`POST /auth/register` tells you when an email is already registered (409).** Needed for a clear error message; it allows checking whether an email has an account.
4. **Password rules are only "8-128 characters".** No check against common or leaked passwords.
5. **No security headers (`helmet`) and no HTTPS.** Fine on localhost; production needs TLS and headers such as `X-Content-Type-Options`.
6. **Readers can review or add to their reading list a book that is still `pending`** if they guess its id. Low impact (they cannot read it). Fix: check `status = approved` in those two `create` methods.
7. **`npm audit` (backend): 3 high findings, all from `effect` inside the Prisma CLI/config.** Dev tooling, not in the request path. The suggested fix is a Prisma downgrade, so it is left alone for now. Frontend: 0 findings.

## Explain: where is the token stored, and what does that choice protect against or expose?

**Where:** in `localStorage`, in one place only (`frontend/src/api/token.ts`). `http.ts` reads it and adds `Authorization: Bearer <token>` to each request. After a refresh, the auth store calls `GET /auth/me` with the stored token to restore the user.

**Protects against CSRF.** The browser never attaches `localStorage` data by itself. A malicious site cannot make a request to our API "as the user", because only our own JavaScript adds the header. Cookies are different: the browser sends them automatically.

**Exposes to XSS.** Any JavaScript that runs on our page can read `localStorage` and send the token away, and the attacker can use it from anywhere until it expires. That is why the app never uses `v-html`, Vue escapes all output, and the token lives only 1 hour.

**The alternative:** an `HttpOnly; SameSite` cookie cannot be read by JavaScript, so XSS cannot steal the token itself (it can still send requests while the page is open). The price is that the browser now sends it automatically, so CSRF has to be handled (`SameSite`, CSRF token) and CORS needs `credentials`. I chose `localStorage` because the API and the frontend are on different origins and it is the simplest correct setup for this project, and I accept the XSS risk, reduced by the points above.
