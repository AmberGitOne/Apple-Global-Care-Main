# Frontend API client

Typed client for the NestJS backend (`../../../../backend`), used to progressively
replace the legacy runtime's `localStorage`-backed demo data with real API calls.

## Files

- `config.ts` — `API_BASE_URL`, read from `NEXT_PUBLIC_API_URL` (see
  `.env.local.example` at the frontend root; copy to `.env.local` and point it at
  your running backend).
- `token-store.ts` — access token in memory, refresh token in `localStorage`
  (key `aglc-refresh-token`, alongside the legacy runtime's own `aglc-*` keys).
- `http-client.ts` — `apiFetch`/`api.get/post/patch/put/delete`. Attaches the
  bearer token, unwraps the backend's `{ data, meta }` envelope, throws
  `ApiError` on failure, and silently refreshes + retries once on a 401.
- `types.ts` — string-union types mirroring every Prisma enum in
  `backend/prisma/schema.prisma`.
- `resources/*.ts` — one file per backend feature module (`tickets.ts`,
  `orders.ts`, `suppliers.ts`, ...), each exporting a small `xApi` object whose
  methods map 1:1 onto that module's controller routes.
- `index.ts` — barrel export; import everything from `@/lib/api`.

## Usage

```ts
import { ticketsApi, ApiError } from "@/lib/api";

const { items, total } = await ticketsApi.list({ folder: "INBOX", page: 1 });

try {
  await ticketsApi.addMessage(ticketId, { body: "On it." });
} catch (e) {
  if (e instanceof ApiError) toast(e.message);
}
```

## Auth

`src/providers/AuthProvider.tsx` wraps the whole app (see `app/layout.tsx`) and
exposes `useAuth()`:

```ts
const { user, isAuthenticated, login, register, logout, isLoading, error } = useAuth();
```

- On mount, it silently calls `POST /auth/refresh` with any stored refresh token
  so a page reload doesn't force a re-login.
- `app/login/` is a real sign-in page wired to `login()` — try it against a
  running backend + seeded database with `admin@appleglobalcare.com` /
  `admin@123!` (every role has its own login in the same
  `{department}@appleglobalcare.com` / `{department}@123!` pattern — see the
  root README for the full table).
- `components/shell/AuthStatusBadge.tsx` is a small floating indicator of the
  *real* signed-in session, intentionally kept separate from the legacy demo's
  "View as" role switcher (which only changes which nav items are visible, not
  who you're authenticated as against the backend).

## Migrating a screen off localStorage

The legacy runtime (`src/lib/legacy/runtime.js`) keeps all demo state in one
closure-scoped `S` object, persisted via `load()`/`save()` to `localStorage`.
To wire a screen to the real API instead:

1. Find the screen's `render*()` function in `runtime.js` (e.g. `renderList()`
   for the ticket mailbox) and the DOM ids it populates.
2. Replace the call that reads from `S` with a call to the matching resource
   in `@/lib/api` (e.g. `ticketsApi.list(...)`), inside a small React component
   that owns its own state and re-renders those DOM nodes — or, for a full
   migration, re-implement that screen's section as real JSX driven by React
   state instead of `innerHTML`.
3. Keep using the same CSS classes (`crm.css`/`responsive.css`) so the screen's
   appearance doesn't change.
