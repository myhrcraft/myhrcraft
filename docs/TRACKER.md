# HRCraft build tracker

One block at a time, in the order of [ARCHITECTURE.md](ARCHITECTURE.md). A block is done only when its tasks, tests and security checks are all ticked. **Waiting on owner** means work cannot continue until you provide something.

| # | Block | Status |
|---|---|---|
| 0 | Architecture and tracker | Done, 2026-11-11 |
| 1 | Access control (RBAC) | Done, 2026-11-11 |
| 2 | Data layer on Supabase | Code done and tested locally, 2026-11-23. **Waiting on owner:** database connection strings in `.env.vercel` |
| 3 | File storage | Supabase bucket code done (pulled forward for Vercel); live test after Block 2 |
| 4 | Course structure | Not started |
| 5 | Video with Bunny | Not started. Needs your Bunny Stream library |
| 6 | Live classes | Not started |
| 7 | Learner experience | Not started |
| 8 | Assessment and certificates | Not started |
| 9 | Payments | Not started |
| 10 | Messages and jobs | Not started |
| 11 | Operations portal | Not started |
| 12 | Security review | Not started |
| 13 | Deploy | Vercel config and runbook ready ([DEPLOY-VERCEL.md](DEPLOY-VERCEL.md)). Owner deploys |
| 14 | Launch readiness | Not started |

## Decisions waiting on the owner

| Decision | Needed by | Notes |
|---|---|---|
| Vercel Pro (about BDT 30,000 a year) or start on a VPS | Block 13 | Vercel Hobby forbids commercial use, including taking payments |
| Supabase Free or Pro | Block 2 | Free has no backups; Block 2 adds our own nightly backup either way |
| Domain name | Block 13 | hrcraft.com is registered by someone else since 2005 |
| Founder profile: his approval of the vision text, plus degree, career history and his own vision line if he wants them shown | Before launch | See "Side task: founder profile" below |

## Side task: founder profile (2026-11-27)

Md. Emdadul Karim, Founder & CEO, on the About page (`/about#founder`) and the home page. Not a numbered block: content and SEO only, no data or access changes.

- [x] Photocard: `scripts/founder-card.mjs` turns the owner's photo `emdadul-karim/3.jpeg` into a portrait on the site's dark gray and a 1200x630 share card (`public/og/emdadul-karim.png`). The photo with another company's logo is not used.
- [x] Content in `src/content/founder.ts` (English and Bangla), only from his LinkedIn profile and his abpbd.org consultant page.
- [x] About page hero is a designed banner from his real studio photo: stage light blended over it, name bar, career line. No AI-generated or staged event photo, by the owner's choice (2026-11-27). The profile photocard uses his office photo so the two do not repeat.
- [x] Full career from LinkedIn (2005 to now, 12 roles) on the About page, as the owner asked. Employers appear as plain text; no logos.
- [x] SEO: About page title and description carry his name and specialisms; Person schema (credentials, topics, LinkedIn, Dhaka, Northern University Bangladesh); Organization schema names him as founder; About page shares the photocard.
- [x] Type check clean; 57 unit tests pass; pages checked in English, Bangla and at phone width with no browser errors.
- [ ] Owner: confirm or rewrite the vision text (written in HRCraft's voice, not a quote).
- [ ] Owner: degree and numbers (people trained, companies served) if they should be shown. LinkedIn shows Northern University Bangladesh but no degree.

## Side task: MYHRCRAFT rebrand and redesign (2026-11-27)

The owner renamed the company MYHRCRAFT and the client chose an eye-catching green; the site no longer looks like IBM. Not a numbered block: look and copy only, no data or access changes.

- [x] Name: every visible "HRCraft" is now "MYHRCRAFT" (pages, SEO and schema, emails, certificate PDF, invoice, legal text, seed data). Internal names stay: cookies `hrcraft_*`, the `hrcraft-private` bucket, `@hrcraft.test` demo accounts, the `HC-` certificate prefix, the dev admin password.
- [x] Logo: wordmark whose Y is a shirt collar with a tie (`src/components/logo.tsx`); the same mark is the favicon (`public/icon.svg`) and sits in the certificate's green band.
- [x] Colour: pop green #14C76B as the one accent (dark text on it), deep green #047A42 for links on white, forest #0E2219 for dark bands. All text pairs checked at 4.5:1 or better.
- [x] Type: Schibsted Grotesk (headings 600 to 800, tight tracking), Geist Mono, Noto Sans Bengali unchanged.
- [x] Shapes: pill buttons, chips and nav links; 1.25rem cards; 0.75rem fields. Rule written at the top of `globals.css`.
- [x] Home: editorial hero that fits one screen, asymmetric bento for the ways in, curved carousel for the five services, asymmetric testimonials. Cards lift with a green edge on hover.
- [x] Header: "About us" is the first link in the top bar.
- [x] Founder banner portrait and share card regenerated on forest green with the new wordmark.
- [x] Type check clean; 57 unit tests pass; home, About, consultancy, courses and 30-Day pages checked in English, Bangla, dark mode and phone width with no browser errors.
- [ ] Browser (e2e) tests not re-run after the redesign.
- [ ] Owner: confirm the logo and green on their own screen.
- [x] Domain: myhrcraft.com, live since 2026-11-28; certificates take the address from `NEXT_PUBLIC_SITE_URL`.

## Side task: security check before the first push (2026-11-27)

Reviewed before the code went to the public GitHub repository.

- [x] **Leaks in the commit:** no keys, passwords or real connection strings; only `.example` env files with placeholders. A client proposal (MEP Group), another company's profile, the owner's raw photos and the Word documents are kept out by `.gitignore`.
- [x] **Fixed, open redirect:** sign-in and sign-up accepted `?next=/\evil.com`, which browsers treat as another site. One tested check now (`src/lib/safe-next.ts`).
- [x] **Fixed, unchecked action arguments:** four server actions take arguments straight from the browser; an object there could act as a database filter. All four now check types (practice answer, exam answer, tab switch, coupon).
- [x] **Middleware:** `src/proxy.ts` now sends signed-out visitors to sign-in before `/admin`, the dashboard, lessons and exams load. It is a first gate only; every page, action and route still checks the session and permission itself.
- [x] **API routes:** all nine reviewed. Private files, certificates and exam pages check the owner; payments are validated with the gateway (amount, currency, transaction); the cron job needs its secret; the test gateway runs only on localhost.
- [x] **Guard tests added:** signed-in pages must check the session; the proxy must cover every private area; actions with direct arguments must check types. 62 unit tests pass.
- [x] Checked on the running site: signed-out redirects, learner kept out of `/admin`, redirect tricks refused, a forged session cookie refused.

**Multi-tenant:** the site is one company, not a multi-tenant platform. Two boundaries matter and both hold:
- Each learner sees only their own orders, work, exams and certificates. Every query is scoped to the signed-in user.
- Client companies are records only Admin and Manager can open. Client accounts have no permissions, and trainers see only projects with a task assigned to them.

**Database-level isolation:** already in place against outside access. Row level security is on for every table, and the public Supabase API is refused for every table (Block 2). Per-user row security inside the app's own connection was not added. It would mean routing every one of the 340 query calls through a per-request database setting, with nothing to test it against until the live database is connected. Revisit in Block 12, or sooner if a client portal is built, which would make companies real tenants.

- [ ] Browser (e2e) tests to re-run with the live database (Block 2).

## Side task: first live deployment (2026-11-28)

- [x] Vercel build fixed: `prisma generate` runs on install without a database address.
- [x] Live database: the Supabase project is in Tokyo (`ap-northeast-1`), reached through the pooler. `npm run supabase -- setup` passed every check: 50 tables with row level security, the API roles refused, a private bucket, one admin, no demo data.
- [x] Vercel settings: every filled value from `.env.vercel` is set for Production. Functions run in Tokyo (`hnd1`), next to the database.
- [x] Domain: `myhrcraft.com` points at Vercel (A record at Hostinger), with HTTPS. `www` redirects to it, because sign-in trusts only `https://myhrcraft.com`.
- [x] Checked live: public pages in both languages, the health check, the sign-in service, and signed-out redirects from `/admin` and the dashboard.
- [ ] SMTP (Block 10), payments (Block 9), and Vercel Pro or a VPS before taking money (Hobby forbids commercial use).

---

## Block 0: Architecture and tracker

- [x] Feature list with status, in ARCHITECTURE.md
- [x] Blocks with a definition of done
- [x] Plan limits checked on the providers' own pages: Vercel, Supabase, Bunny (2026-11-11)

## Block 1: Access control (RBAC)

**Goal:** one permission table decides who may do what, and every page, server action, API route and file read checks it on the server.

### Problems found before starting
- Trainers could open and download **client documents**, because the file route treated every staff member the same.
- Trainers could edit **any** course's modules and lessons, not only their own.
- A lesson's module came from the form, so a trainer could move a lesson into another course.
- Trainers saw the **lead pipeline**, which holds prospects' names, phones and emails.
- Roles were checked with two fixed lists (`STAFF`, `ADMIN_ONLY`) in 77 places, plus `role === "ADMIN"` checks in the interface.

### Tasks
- [x] 1.1 Permission table in `src/lib/rbac.ts`: 39 permissions, roles Admin, Manager, Trainer, Client, Learner
- [x] 1.2 Manager role and `AuditLog` table, migration `20261111090000_rbac_manager_audit`
- [x] 1.3 `requirePermission` in `src/lib/session.ts`; record checks in `src/lib/access.ts` for courses, lessons, batches, projects, tasks and grading
- [x] 1.4 All 77 old role checks replaced: 47 actions, 30 admin pages, 2 API routes, learner area, sign-in and header
- [x] 1.5 Admin menu, dashboard tiles and page controls follow permissions
- [x] 1.6 Role changes validated against the role list; an admin cannot change their own role
- [x] 1.7 Audit log for roles, payments, refunds, certificates, coupons, settings, SME plans, courses, deleted lessons and trainer fees; page at `/admin/audit`
- [x] 1.8 Demo Manager account `manager@hrcraft.test`

### Tests and security checks
- [x] Unit test `src/lib/rbac.test.ts`: the whole table, written out role by role, so any widening of access has to be a deliberate edit
- [x] Guard test `src/lib/guards.test.ts`: fails if a staff action, admin page or API route skips its check, if a public form is not rate limited, or if code compares roles outside `rbac.ts`
- [x] Browser tests: Manager and Trainer menus and refused pages; a trainer gets "not found" for a course they do not teach and for a client document; a trainer can change only their own project task; role change shows in the audit log
- [x] Type check clean; 46 unit tests and 39 browser tests pass on a production build; no server or browser errors; phone width checked
- [x] Manual review of every server action (below)

### What changed for each role
| Role | Gained | Lost |
|---|---|---|
| Manager (new) | Leads, call slots, clients and their files, projects, batches, orders, payment confirmation, people lookup, review moderation | |
| Trainer | | Lead pipeline, call slots, review moderation; other trainers' courses, batches, project tasks and assignments; client documents |

### Review findings
- **Fixed:** trainers could download client documents; edit any course; move a lesson into another course through the form; mark attendance in any batch; change any project task; see the lead pipeline.
- **Fixed:** two forms each had two fields with the same id, so a label filled the wrong field (client documents, site content).
- **Fixed in Block 2 (2026-11-23):** guest invoice links used a transaction ID with only 32 random bits. New IDs carry 80 random bits. Orders made before keep their old ID.
- **Fixed in Block 2 (2026-11-23):** the sign-in and form rate limits lived in one server's memory, so they did not hold across Vercel instances. They are now counted in Postgres.
- **Accepted:** any staff member with the blog permission can edit any post, and trainers can publish to the question bank. Both are trust decisions, not leaks. Revisit in Block 12 if you want a review step.

## Block 2: Data layer on Supabase

**Goal:** the app runs on the owner's Supabase project, its API is locked, and a backup is restored once.

### Tasks
- [x] 2.1 Database connection over TLS with Supabase's root certificate pinned (`src/lib/db-url.ts`, `src/lib/supabase-ca.ts`); small pools on Vercel
- [x] 2.2 Supabase API lockdown: row level security on every table, all rights revoked from `anon`, `authenticated` and `service_role`, also for future tables (`prisma/supabase-lockdown.sql`, migration `20261122090100_supabase_lockdown`)
- [x] 2.3 Rate limits in Postgres (`RateLimit` table, migration `20261122090000_rate_limit`): Better Auth's sign-in, sign-up and reset limits, and the form limits in `src/lib/rate-limit.ts`; old counters cleared by the daily job
- [x] 2.4 Sign-in hardening: trusted origins (apex and www), secure cookies, sessions revoked on password reset, 128-character password cap, Vercel's own IP header
- [x] 2.5 Start-up check that refuses unsafe settings (`src/lib/env.ts`, `src/instrumentation.ts`)
- [x] 2.6 Live settings kept apart in `.env.vercel`; `.env` no longer holds Supabase keys; `.gitignore` and `.vercelignore` exclude every env file
- [x] 2.7 `npm run supabase -- setup | migrate | storage | seed | verify | backup | restore-check` (`scripts/supabase.mjs`)
- [x] 2.8 Vercel: `vercel.json` with the daily cron; the cron route now answers Vercel's GET; EC2 deploy job only runs when configured
- [x] 2.9 Private uploads to Supabase Storage (Block 3 work pulled forward: Vercel's disk is read-only)
- [ ] 2.10 Run `npm run supabase -- setup` against the live project. **Waiting on owner:** `DATABASE_URL`, `DIRECT_URL`, `SEED_ADMIN_EMAIL` in `.env.vercel`
- [ ] 2.11 First backup and restore check against the live project

### Tests and security checks
- [x] Unit tests `src/lib/production.test.ts`: start-up rules, TLS settings, the pinned certificate's fingerprint and expiry, lockdown SQL identical in the migration and the re-applied file
- [x] Type check clean; 57 unit tests pass; production build passes; 39 browser tests pass on the production build
- [x] Local database: both migrations applied, row level security on 50 of 50 tables, no drift between schema and migrations
- [x] Production build with limits on: the 11th wrong password in a minute gets 429; the form limit returns 429 after 60 tracking calls; counters are in the `RateLimit` table
- [x] Sign-up with `"role":"ADMIN"` creates a LEARNER; a sign-in from another origin gets `INVALID_ORIGIN`; signed-out file download, path traversal, unknown invoice and the mock gateway all answer 404; `/admin` sends a signed-out visitor to sign-in
- [x] Browser bundles hold no secret values; only `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_GA_ID` reach the browser
- [x] Live, 2026-11-23, from outside through the REST API: all 49 tables exist (owner ran the SQL in Supabase's editor) and every one refuses both the anon and the service_role key (42501)
- [ ] Live: migration history recorded (`npm run supabase -- migrate` compares the hand-made tables with the schema first), admin seeded
- [ ] Live: `npm run supabase -- verify` passes (REST API with the anon key returns no rows; public and anon reads of a private file are refused)

### Review findings
- **Fixed:** uploads would have failed on Vercel, whose disk is read-only. They go to the private Supabase bucket.
- **Fixed:** Vercel Cron calls GET, but the daily job only answered POST, so it would never have run.
- **Fixed:** the database connection had no TLS settings; against Supabase it would have run unencrypted or failed on the certificate.
- **Open, accepted for now:** `npm audit` reports a high-severity ReDoS in `effect`, used only by the Prisma command-line tool while migrating, never by the running site. Fixed when Prisma updates it.
- **Open, Block 9:** paid checkout shows an error on the live site until a payment method is connected.
- **Open, Block 10:** without SMTP, password-reset emails are only logged.
- **Open, Block 12:** a full Content-Security-Policy with script nonces; for now only `object-src`, `base-uri` and `frame-ancestors` are set.
- **Note:** browser tests use `AUTH_RATE_LIMIT=off`, which works only when the site address is localhost.
