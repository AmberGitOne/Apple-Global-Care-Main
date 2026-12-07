# Apple Globalcare CRM

A full internal CRM/ops console — service desk, patient cases, sourcing, quotes, orders,
QA release, warehouse, cold chain, supply chain, HR & payroll, legal, and more — split
into a separate **frontend** and **backend**, as requested.

## Structure

```
AppleGlobalcare-CRM.html   The original single-file HTML/CSS/JS prototype (reference only)
extracted/                 Build-time extraction & code-generation scripts + their output
                           (CSS, screen HTML fragments, ported JS runtime) — not shipped,
                           used only to generate frontend/src/lib and frontend/src/components
frontend/                  ✅ Next.js (App Router, TypeScript) app, pixel-exact port of the
                           original, fully responsive, now wired to the backend's real API
                           (typed client, auth, login page). See frontend/README.md.
backend/                   ✅ NestJS + Prisma + Supabase (PostgreSQL) API, 24 feature modules
                           covering every screen, with a growing unit test suite. See
                           backend/README.md for full details.
.github/workflows/ci.yml   ✅ CI: lint + typecheck + test + build for both apps on every push/PR.
package.json (root)        ✅ Convenience scripts to install/dev/build/lint/test both apps
                           together from one place (see "Running everything" below).
```

## What was done

1. **Read & reverse-engineered** the ~9,300-line single HTML file: its embedded CSS
   (themes + 20 department colour variants), its 77 distinct `data-screen` sections, and
   its ~3,800 lines of vanilla-JS runtime (routing, theming, role-based nav, and a full
   ticket-mailbox/HR/sourcing/QA/warehouse/cold-chain business-logic simulator).
2. **Extracted** every piece programmatically (via scripts in `extracted/`) to guarantee
   a byte-exact port rather than risking manual transcription errors across 77 screens.
3. **Scaffolded a proper Next.js project** (`frontend/`) with:
   - A persistent `AppShell` layout (sidebar, topbar, flow bar, mobile nav) matching the
     original's exact DOM/CSS structure.
   - A real, static, SEO-friendly route per screen (`/command`, `/tickets`, `/payroll`,
     …) via a dynamic `[screen]` route + `generateStaticParams()` — instead of the
     original's single URL with hidden/shown `<section>` hacks.
   - Custom hooks (`useCrmNavigation`, `useCrmTheme`, `useCrmRole`) bridging the ported
     vanilla-JS runtime with the Next.js router/React state.
   - Route-level `loading.tsx` skeletons and a friendly `not-found.tsx`.
   - Self-hosted fonts via `next/font` (no external Google Fonts round-trip).
4. **Verified** the build (`npm run build`) statically generates all 77 screens
   successfully, and that running the production server serves `/command`, `/tickets`,
   `/payroll` with 200s, correct per-screen `<title>`s, and a 404 page for unknown
   screens.

## Backend

Built with NestJS + Prisma + **Supabase Postgres**, structured as 26 feature modules
(one per screen group): auth/users, tickets (service desk mailbox), labels, routing
rules, SLA targets, notifications, patient cases, RFQs (sourcing), quotes,
prescriptions, orders (fulfilment pipeline), QA releases, deviations, customer
accounts, **documents (PI/PO templates — see below)**, suppliers, warehouse, cold
chain, employees, leave requests, holidays, and settings. Every module follows the
same `dto/ + controller + service + module` shape. JWT auth with access/refresh
tokens and a role guard mirror the frontend's existing `ROLES` map. See
`backend/README.md` for the full structure, setup instructions (including the Supabase
connection-string steps), and conventions.

**Verified**: the Prisma schema validates and generates cleanly; the NestJS app
compiles with zero TypeScript/ESLint errors; it boots with all 26 modules and every
route initializing successfully; and **85 Jest unit tests across 12 suites** pass,
covering auth (register/login/refresh/me), orders (stage pipeline), warehouse (pick →
pack → dispatch state machine), suppliers (pagination/certificates), routing rules
(reordering), holidays (request approval flow), and documents (PI/PO numbering, PDF
rendering, send-and-mark-sent).

### Proforma Invoice / Purchase Order templates

The **Finance** screen (Proforma Invoices) and **Purchasing** screen (Purchase
Orders) can generate a document straight from a template matching the company's
existing PI/PO layout, preview the rendered PDF inline, and send it to the
customer/supplier by email in one click:

- Backend: `backend/src/documents` — `POST /documents` (create from the form),
  `GET /documents/:id/pdf` (streams the rendered PDF, built with `pdfkit`),
  `POST /documents/:id/send` (emails the PDF as an attachment via `nodemailer`,
  then marks the document `SENT`). Restricted to `ADMIN`, `DSALES`, `DACCT`, `DPROC`.
- Company letterhead (name, address, GSTIN, bank details) and outbound SMTP
  credentials are both read from `backend/.env` — see `COMPANY_*` and `SMTP_*` in
  `backend/.env.example`. Leaving `SMTP_HOST` empty disables sending (the API
  returns `503` instead of silently failing); the PDF template renders a
  text-only letterhead/signature block if `COMPANY_LOGO_PATH`/`COMPANY_SIGNATURE_PATH`
  aren't set to a real image file.

## Demo login credentials

Every seeded account (created by `backend/prisma/seed.ts`) follows one fixed,
predictable pattern — **department is the lowercased `Role` enum value**:

```
email:    {department}@appleglobalcare.com
password: {department}@123!
```

| Role (name on screen)              | Email                          | Password          |
|-------------------------------------|---------------------------------|--------------------|
| Admin (full access to every screen) | `admin@appleglobalcare.com`     | `admin@123!`       |
| SBU head · Apollo                   | `sbu@appleglobalcare.com`       | `sbu@123!`         |
| Sales team                          | `dsales@appleglobalcare.com`    | `dsales@123!`      |
| Marketing team                      | `dmkt@appleglobalcare.com`      | `dmkt@123!`        |
| Digital marketing team              | `ddigital@appleglobalcare.com`  | `ddigital@123!`    |
| Design team                         | `ddesign@appleglobalcare.com`   | `ddesign@123!`     |
| Support team                        | `dsupport@appleglobalcare.com`  | `dsupport@123!`    |
| Processing team                     | `dproc@appleglobalcare.com`     | `dproc@123!`       |
| Shipping team                       | `dship@appleglobalcare.com`     | `dship@123!`       |
| Warehouse team                      | `dwh@appleglobalcare.com`       | `dwh@123!`         |
| Sourcing team                       | `dsource@appleglobalcare.com`   | `dsource@123!`     |
| Pharmacy team                       | `dpharm@appleglobalcare.com`    | `dpharm@123!`      |
| Quality & regulatory team           | `dqual@appleglobalcare.com`     | `dqual@123!`       |
| Accounts team                       | `dacct@appleglobalcare.com`     | `dacct@123!`       |
| Legal team                          | `dlegal@appleglobalcare.com`    | `dlegal@123!`      |
| IT & systems team                   | `dit@appleglobalcare.com`       | `dit@123!`         |
| HR & admin team                     | `dadmin@appleglobalcare.com`    | `dadmin@123!`      |

Logging in as **Admin** lands on Command Centre with every screen visible
(the legacy router's `ROLES.admin.all === true`), including the "View as"
preview dropdown. Logging in as any other role redirects straight to that
role's own home screen and restricts the sidebar nav to only the screens
that role is permitted to see — driven by the real signed-in JWT, not a
cosmetic switcher (see `frontend/src/hooks/useCrmRoleSync.ts`).

> ⚠️ These are demo credentials for local development only. Rotate every one
> of them (and the JWT secrets in `backend/.env`) before any non-local
> deployment. New accounts beyond these 17 can only be created by an existing
> ADMIN/DADMIN/DIT user via `POST /auth/register` or `POST /users` — public
> self-registration is intentionally disabled (see
> `backend/src/auth/auth.controller.ts`).

## Frontend ↔ backend wiring

- `frontend/src/lib/api/` — a fully typed API client: one `xApi` module per backend
  feature (tickets, orders, suppliers, warehouse, cold-chain, employees, leave
  requests, holidays, settings, users, ...), a shared fetch wrapper with automatic
  JWT attach + silent-refresh-and-retry-once on a 401, and enum/type definitions
  mirrored 1:1 from `backend/prisma/schema.prisma`. See `frontend/src/lib/api/README.md`.
- `frontend/src/providers/AuthProvider.tsx` — real session state (`useAuth()`) backed
  by `POST /auth/login|register|refresh|logout` and `GET /auth/me`, wrapping the whole
  app in `app/layout.tsx`.
- `app/login/` — a real, working sign-in page styled with the CRM's own CSS classes.
- `components/shell/AuthStatusBadge.tsx` — a small floating indicator of the real
  signed-in session, kept deliberately separate from the legacy demo's "View as" role
  switcher.

**Verified**: both projects' TypeScript, ESLint, and `next build`/`nest build` are
clean; the login page and every screen route return `200` from a running production
build.

## Running everything together

```bash
npm run install:all   # npm install in both frontend/ and backend/
npm run dev           # runs both dev servers concurrently (frontend :3000, backend :4000)
npm run build          # builds backend then frontend
npm run lint           # lints both
npm test               # runs the backend's Jest suite
```

(Each app also has its own full script set — see `frontend/README.md` and
`backend/README.md`.)

## Next steps

1. Point `backend/.env`'s `DATABASE_URL`/`DIRECT_URL` at a real Supabase project, then
   run `npm run prisma:migrate && npm run seed` to create and populate the schema.
2. Progressively migrate each of the 77 screens off the legacy runtime's
   `localStorage`-backed demo data onto the new `@/lib/api` client, screen by screen
   (pattern documented in `frontend/src/lib/api/README.md`).
3. Expand backend unit-test coverage to the remaining feature modules and add live
   e2e tests once a disposable test database is available in CI.
