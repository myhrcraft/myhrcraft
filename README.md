# HRCraft

HR consultancy and professional training platform for Bangladesh, in English and Bangla: public website, CRM, LMS, Practice Arena, 30-Day Certification, exams with verifiable certificates, and an admin portal.

The target architecture (Supabase, Bunny Stream, Vercel, then a VPS) and the build order are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Progress, block by block, is in [docs/TRACKER.md](docs/TRACKER.md).

**Stack:** Next.js 16, React 19, TypeScript, Tailwind 4, PostgreSQL with Prisma 7, Better Auth, SSLCommerz.

## Run it locally

One command runs the whole site with sample data. It needs only Node 22: `npm run dev` starts its own private Postgres in `.localdb/preview`. Every page, including signed-in ones, is linked from <http://localhost:3000/en/preview>. [docs/LOCAL-TESTING.md](docs/LOCAL-TESTING.md) has the test logins and a checklist to work through before deploying.

```bash
npm install
npm run dev          # npm run dev:reset wipes the sample data
```

To use a real database, set `UI_PREVIEW="false"` in `.env`. Preview mode has no effect in production builds. With PostgreSQL installed on Windows, `npm run local` sets up a separate local database without the sample activity.

To set it up by hand you need Node 22 and PostgreSQL. `docker compose up -d db` starts a database on port 5544, or point `DATABASE_URL` at your own.

```bash
cp .env.example .env        # then set the secrets and SEED_ADMIN_PASSWORD
npm install
npx prisma migrate deploy
SEED_DEMO=true npm run db:seed
npm run dev
```

Open <http://localhost:3000>.

| Demo login (only with `SEED_DEMO=true`) | Password | Role |
|---|---|---|
| Your `SEED_ADMIN_EMAIL` | Your `SEED_ADMIN_PASSWORD` | Admin |
| manager@hrcraft.test | Demo-Manager-2026 | Manager |
| trainer@hrcraft.test | Demo-Trainer-2026 | Trainer |
| assessor@hrcraft.test | Demo-Assessor-2026 | Second assessor |
| learner@hrcraft.test | Demo-Learner-2026 | Learner |

With `PAYMENT_PROVIDER="mock"`, checkout goes to a local test page instead of a real gateway. The mock refuses to run on anything but localhost.

## Tests

```bash
npm test              # business rules: chip unlocks, streaks, exam grading, payment validation
npm run typecheck

# Browser tests need a production build with demo data, on port 3000
npm run build && npm start
npm run test:e2e
```

## Where things are

```
src/app/[locale]/(site)   Public pages, cached and server-rendered for SEO
src/app/[locale]/(app)    Learner dashboard, course player, 30-day board, exam room
src/app/admin             Admin Operations Portal
src/app/api               Payment callbacks, downloads, health check, daily cron
src/actions               Server actions. Every export is a public endpoint, so each checks auth
src/lib                   Business logic. *-logic.ts files are pure and unit-tested
src/content               Service pages, 30-day curriculum, starter questions, legal drafts
prisma                    Database schema, migrations and seed
deploy, Dockerfile        Production setup. Start with docs/DEPLOY-AWS.md
```

## Rules worth keeping

- **Every access decision goes through `src/lib/rbac.ts`.** Pages and staff actions start with `requirePermission`, records owned by a trainer are checked in `src/lib/access.ts`, and `src/lib/guards.test.ts` fails if a check is missing or a role is compared anywhere else.
- **Keep internal helpers out of `src/actions`.** Next.js exposes every export of a `"use server"` file as an endpoint. Functions that trust their arguments belong in `src/lib`, such as `src/lib/assessment.ts`.
- **Never select `correctIndex` for the exam room.** Answers stay on the server, and grading happens there.
- **Pages that read cookies or `searchParams` need `export const dynamic = "force-dynamic"`.** The locale layout's `generateStaticParams` makes pages cacheable by default, and a dynamic read in such a page crashes in production only.
- **Do not seed fake proof.** Testimonials, logos and numbers come only from staff, in the admin portal.
- **Public copy avoids figures from the law unless they have been checked**, since the Labour Act is still changing.

## Feature status against the plan

| Area | Status |
|---|---|
| Public site, bilingual pages, SEO, CTAs, WhatsApp, lead forms | Done |
| Consultancy pages, SME plans, call booking, health check | Done |
| Courses: catalogue, player, quizzes, assignments, live links, coupons, reviews | Done |
| Practice Arena, points, streaks, badges, leaderboards, public profiles | Done |
| 30-Day Certification: chip board, unlocks, quizzes, capstone by two assessors, final exam | Done |
| Certification exams, integrity log, PDF certificates, QR verification | Done |
| Offline batches, seat limits, early-bird prices, QR tickets, check-in | Done |
| Admin: CRM, clients, batches, CMS, question bank, certificates, finance, refunds | Done |
| Admin: project and audit tracker, trainer pool with fee records, dues by client | Done |
| Payments through SSLCommerz | Written, not yet run against the real gateway |
| S3 uploads | Written, only local disk storage tested so far |
| Course + exam bundles | Not built. Use coupons for now |
| SMS and WhatsApp reminders | Not built. Email reminders work |
| Corporate cohorts with team progress | Not built |
| Client portal, discussion and Q&A, employer talent search (Phase 4) | Not built |
| Free calculators (final settlement, leave, salary) | Not built. Formulas need checking against current law first |
