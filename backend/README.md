2# Apple Globalcare CRM — Backend

NestJS + Prisma + **Supabase (PostgreSQL)** API powering every one of the frontend's 77
screens — service desk, patient cases, sourcing, quotes, prescriptions, orders, QA
release, warehouse, cold chain, suppliers, HR & payroll, and admin settings.

## Stack

- **Framework**: NestJS 10 (TypeScript, modular, dependency-injected)
- **Database**: **Supabase Postgres** via **Prisma ORM** (`prisma/schema.prisma` — 30+
  models). Supabase is used purely as a managed Postgres host here — Prisma talks to it
  over the standard Postgres wire protocol, the same as any other Postgres instance.
- **Auth**: JWT (access + refresh tokens) with `passport-jwt`, `bcrypt` password hashing,
  and a `RolesGuard` mirroring the frontend's existing `ROLES` map (admin, sbu, dsales,
  dmkt, ddigital, ddesign, dsupport, dproc, dship, dwh, dsource, dpharm, dqual, dacct,
  dlegal, dit, dadmin)
- **Validation**: `class-validator` / `class-transformer` DTOs on every endpoint
- **Docs**: Swagger / OpenAPI, served at `/docs`
- **Security**: `helmet`, CORS restricted to the frontend origin, global rate limiting
  (`@nestjs/throttler`)
- **Testing**: Jest (unit) + Supertest (e2e)

## Getting started (Supabase)

1. Create a free project at [supabase.com](https://supabase.com) (or use an existing one).
2. Go to **Project Settings → Database → Connection string** and copy both:
   - **Transaction pooler** (port `6543`) → goes in `DATABASE_URL`
   - **Session/direct** (port `5432`) → goes in `DIRECT_URL`
   (Prisma needs the direct connection for migrations because the pooler can't run them.)

```bash
npm install
cp .env.example .env        # paste in your two Supabase connection strings + JWT secrets
```

```bash
npm run prisma:migrate      # creates tables in Supabase from prisma/schema.prisma
npm run seed                # seeds routing rules, SLA targets, labels, a demo admin
npm run start:dev           # http://localhost:4000/api/v1, docs at /docs
```

Demo logins (created by the seed script) follow one fixed pattern — one
account per role:

```
email:    {department}@appleglobalcare.com
password: {department}@123!
```

e.g. `admin@appleglobalcare.com` / `admin@123!`, `dlegal@appleglobalcare.com` /
`dlegal@123!`. **See the root `README.md` for the full printed table of all 17
logins** — change every one of these immediately in any non-local environment.

```bash
npm run build        # compile to dist/
npm start             # run the compiled build
npm run lint          # eslint --fix
npm test              # unit tests
npm run test:e2e      # end-to-end tests (needs a reachable Supabase database)
npm run prisma:studio # visual DB browser (works against Supabase directly)
```

> No local Postgres/Docker needed — Supabase is the database for every environment
> (dev, test, prod), just pointed at a different project/schema per environment.

## Project structure

```
prisma/
  schema.prisma          All 30+ models: User, Ticket, PatientCase, Rfq, Quote,
                          Prescription, Order, QaRelease, Deviation, Supplier,
                          WarehouseItem, ColdChainShipment, Employee, LeaveRequest,
                          Holiday, AppSetting, and their join/log/check tables.
  seed.ts                 Seeds routing rules, SLA targets, labels, a demo admin +
                          support user, and one demo patient case/ticket.

src/
  main.ts                 Bootstrap: helmet, CORS, global prefix (api/v1), global
                          ValidationPipe, global exception filter, Swagger at /docs.
  app.module.ts            Root module — wires every feature module + the three
                          global guards (JwtAuthGuard → RolesGuard → ThrottlerGuard)
                          and the global TransformInterceptor.

  config/
    configuration.ts        Single typed config factory read via @nestjs/config.

  prisma/
    prisma.service.ts        Injectable PrismaClient wrapper (connect/disconnect
                            lifecycle hooks + a test-only cleanDatabase() helper).
    prisma.module.ts         @Global() module exporting PrismaService.

  common/
    decorators/
      public.decorator.ts      @Public() — skip the global JWT guard
      roles.decorator.ts       @Roles(...) — restrict a route to specific roles
      current-user.decorator.ts  @CurrentUser() — pull the JWT payload off the request
    guards/roles.guard.ts     Enforces @Roles() metadata (ADMIN always passes)
    filters/all-exceptions.filter.ts  Uniform { statusCode, error, message, path,
                              timestamp } JSON error shape for HTTP + Prisma errors
    interceptors/transform.interceptor.ts  Wraps every response in { data, meta }
    dto/pagination-query.dto.ts  Shared page/pageSize/q query DTO + Paginated<T> type

  auth/                      Register, login, refresh, logout, me — JWT strategy +
                            guard, DTOs, AuthenticatedUser type.
  users/                     Admin-facing user management (create/list/update/
                            deactivate/delete), role-restricted to ADMIN/DADMIN/DIT.

  tickets/                   Service desk mailbox: folders, priorities, channels,
                            labels, routing rules, messages/notes, bulk actions,
                            folder counts for the mailbar badges.
  labels/                    Gmail-style ticket labels (CRUD).
  routing-rules/             Keyword → desk rules (Admin screen), reorderable.
  sla-targets/                Per-desk first-reply SLA targets (Admin screen).
  notifications/              The bell-icon notification panel.

  patient-cases/              Case hub: timeline + linked tickets/RFQs/quotes/
                            orders/prescriptions.
  rfqs/                       Sourcing RFQs with per-country partner lines + log.
  quotes/                     Patient quotes with A/B/C sourcing options + log.
  prescriptions/               Rx verification queue: checks, prescriber queries,
                            SLA flag, release/reject.
  orders/                     Fulfilment pipeline (5 stages) + per-order log.
  qa-releases/                 QA/QC batch release: checks, status, quarantine.
  deviations/                  Quality deviations linked to a QA release.

  suppliers/                   Supplier master + certificates (GDP/WDA/etc.).
  warehouse/                   Pick → pack → dispatch state machine, FEFO flag,
                            cold-chain flag, photo-on-dispatch tracking.
  cold-chain/                  Shipment loggers, excursion state, release/CAPA
                            decisions.

  employees/                   Employee directory, benefits, KPIs for the HR
                            dashboard (on payroll / on probation / missing docs).
  leave-requests/               Leave applications: "My Leave" (mine=true) and
                            "Leave Management" (all, waiting-first) views.
  holidays/                     Company holiday calendar + HR-proposed requests
                            that Admin approves/rejects.

  settings/                     Generic key/value app settings (e.g. marginFloor).
  health/                       Public, unauthenticated health check.

test/
  jest-e2e.json, health.e2e-spec.ts   e2e harness (extend per-module as needed).
```

## Conventions used in every feature module

Each module follows the same shape, so new modules (or new screens) are easy to
add consistently:

```
<feature>/
  dto/                       class-validator DTOs (CreateXDto, UpdateXDto, QueryXDto)
  <feature>.controller.ts     Thin HTTP layer — delegates to the service
  <feature>.service.ts        All business logic + Prisma queries
  <feature>.module.ts          Wires controller + service, exports the service if
                              other modules need it
```

- **Route ordering**: literal routes (e.g. `GET /tickets/folder-counts`) are always
  declared before parametrised ones (`GET /tickets/:id`) in each controller, so Express
  doesn't swallow them as an `:id` match.
- **Auth by default**: every route requires a valid JWT unless annotated `@Public()`.
  Add `@Roles(Role.X, Role.Y)` to further restrict a route; `Role.ADMIN` always passes,
  matching the frontend's `ROLES.admin.all === true`.
- **Pagination**: list endpoints that can grow large (tickets, suppliers) accept
  `?page=&pageSize=&q=` via `PaginationQueryDto` and return `{ items, total, page,
  pageSize }`, which `TransformInterceptor` reshapes into `{ data, meta }`.

## Wiring up the frontend

The frontend currently persists its demo data to `localStorage` (see
`frontend/src/lib/legacy/runtime.js`'s `load()`/`save()`). The next step is to replace
that with calls to this API, module by module — the DTO/entity shapes here were
modelled directly on that file's `SEED` object so the mapping is close to 1:1.
