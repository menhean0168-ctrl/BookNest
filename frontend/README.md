# BookNest frontend

Vue 3 + TypeScript + Vite + Vue Router + Pinia, talking to the NestJS API in `../backend`.

## How to run

```sh
npm install
# terminal 1: start the backend (see ../backend/README.md), API at http://localhost:3000
npm run dev   # terminal 2: app at http://localhost:5173
```

Demo logins (from the backend seed): `dara@example.com` / `reader12345` (reader), `admin@example.com` / `admin12345` (admin). Or register a new account.

Another API address: set `VITE_API_URL` (default `http://localhost:3000`).

## Structure

- `src/api/`: `http.ts` (adds the `Authorization` header), `token.ts` (the only file that touches the token in the browser) plus one file per resource.
- `src/stores/`: Pinia stores (`books`, `reviews`, `auth`). `auth` holds the user and restores the session on page load.
- `src/router/index.ts`: route guards (`requiresAuth`, `requiresAdmin`, `guestOnly`). They only shape the UI; the API enforces the rules.
- `src/views/`, `src/components/`: pages and reusable components.

## Checks

```sh
npm run lint
npm run build
npm run test:unit
```

## State: store vs component

- **Store:** data shared across pages or loaded from the API (books, categories, reviews, `loading`, `error`) and the logged-in user.
- **Component:** state only one component needs (form fields, validation messages, search text).
- **Why:** shared data in one place avoids copies and refetching. Local UI state stays in the component so the store stays small.
