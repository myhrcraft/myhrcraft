# HRCraft architecture

This is the target architecture for running HRCraft's courses and classes in production. It replaces the earlier EC2 + RDS + S3 plan in [DEPLOY-AWS.md](DEPLOY-AWS.md). Work happens block by block, in the order below, and [TRACKER.md](TRACKER.md) records every task and security check.

## Decisions

| Area | Choice | Why |
|---|---|---|
| Database | **Supabase** PostgreSQL, through Prisma | The owner's choice. Supabase is plain PostgreSQL, so the same schema and migrations run on a VPS later. |
| Sign-in | **Better Auth**, keeping users and sessions in our own tables | Already built and tested, and it runs unchanged on Vercel or a VPS. Supabase Auth would mean rewriting sign-in and moving every user. |
| Supabase's public API | **Locked down**: row-level security on, `anon` and `authenticated` have no table rights | Supabase exposes the `public` schema over its REST API by default. The app never uses it, so nobody else should either. |
| Files | **Supabase Storage**, private bucket, through its S3-compatible API | Vercel has no permanent disk. The existing S3 code works with an endpoint change. |
| Video | **Bunny Stream** | The owner's choice. Signed embeds, domain lock, adaptive streaming, browser uploads. |
| Hosting now | **Vercel**, with the HRCraft domain | The owner's choice. See the plan limits below. |
| Hosting later | **VPS** with the existing Docker image and Caddy | The app reads only environment variables, so moving needs no code change. |
| Access control | **RBAC**: roles map to named permissions, checked on the server for every page, action and file | One table of who may do what, tested automatically. |
| Payments | **Manual bKash or bank transfer first**, confirmed by staff; **SSLCommerz** switched on later | SSLCommerz's BDT 25,500 setup fee is above the current budget. |

### Plan limits that affect HRCraft

| Service | Limit | What it means |
|---|---|---|
| Vercel Hobby (free) | "Restricted to non-commercial personal use only". Taking payments counts as commercial. Cron runs at most once a day. | A site that sells courses needs **Vercel Pro, USD 20 a month (about BDT 30,000 a year)**, which is above the BDT 15,000 budget. The other route is the VPS from day one. **Decide before Block 13.** |
| Supabase Free | 500 MB database, 1 GB files, 5 GB egress, 50 MB per file. **No automatic backups.** Paused after a week with no activity. | Enough to start. The daily job keeps it active, and Block 2 adds our own nightly backup. Supabase Pro (USD 25 a month) adds daily backups. |
| Bunny Stream | Pay as you go, USD 1 a month minimum. Storage from USD 0.01 a GB; delivery in Asia USD 0.03 a GB. | Cost follows hours watched. |

## How it fits together

```
Learner / staff browser
        │ HTTPS
        ▼
Next.js app on Vercel (later: VPS, Docker + Caddy)
  ├─ Pages, server actions, API routes     every one checks a permission
  ├─ Better Auth                            sessions in Postgres
  ├─ Daily job (/api/cron/daily)            reminders, streaks, keeps Supabase awake
  │
  ├──► Supabase Postgres    via the connection pooler (app) and a direct link (migrations)
  ├──► Supabase Storage     private bucket: assignments, client documents
  ├──► Bunny Stream         video library; the app signs uploads and playback links
  ├──► Email (SMTP)         sign-up, resets, receipts, class reminders
  └──► Payments             manual confirmation now, SSLCommerz later
```

## Course format

Courses follow the structure IBM uses on its learning platforms (Skills Network, SkillsBuild): short modules, a mix of video, reading and hands-on work, practice before graded checks, and a verifiable credential at the end. The product never uses IBM's name.

```
Learning path (optional, several courses → one certificate)
└─ Course
   ├─ Module 1..n          each with learning objectives and an estimated time
   │  ├─ Video             Bunny Stream, progress tracked
   │  ├─ Reading
   │  ├─ Hands-on task     submitted, graded by a trainer
   │  ├─ Practice quiz     not graded, unlimited tries
   │  ├─ Graded quiz       counts toward completion, pass mark set per course
   │  └─ Live class        date, link, reminder, attendance, recording
   ├─ Final exam or final project
   └─ Certificate          issued when all graded items pass; public QR verification
```

## Roles

| Role | Who | Can do |
|---|---|---|
| Admin | Owner | Everything, including money, roles and site settings |
| Manager | Operations staff | Leads, clients, projects, batches, orders and payment confirmation, people lookup. No finance totals, roles or site settings |
| Trainer | Instructors and assessors | Their own courses, lessons and batches, grading, the question bank, blog posts, assigned project tasks |
| Client | A company's contact | Their own learning account (client portal comes later) |
| Learner | Anyone enrolled | Their own courses, exams, certificates, orders and files |

The full permission table lives in `src/lib/rbac.ts`, and a test fails if any page or action skips the check.

## Features

**Have** means it exists and was tested earlier. **Adapt** means it exists but changes for this architecture. **New** means it still has to be built.

| Area | Feature | Status | Block |
|---|---|---|---|
| Access | Roles, permission table, server checks everywhere | Adapt | 1 |
| Access | Trainers limited to their own courses and batches | New | 1 |
| Access | Audit log of sensitive actions | New | 1 |
| Data | Supabase connection, pooler, migrations | New | 2 |
| Data | Supabase API lockdown (RLS, revoked rights) | New | 2 |
| Data | Nightly backup and a tested restore | New | 2 |
| Files | Private uploads on Supabase Storage | Adapt | 3 |
| Courses | Course, module, lesson editor, bilingual | Have | 4 |
| Courses | Module objectives, practice vs graded quiz, completion rules, final exam or project | New | 4 |
| Courses | Learning paths | New | 4 |
| Video | Upload from the admin portal to Bunny | New | 5 |
| Video | Signed, domain-locked playback; watch progress | New | 5 |
| Live classes | Schedule, join link, calendar file, reminders | Adapt | 6 |
| Live classes | Attendance and recordings | New | 6 |
| Learning | Enrolment, dashboard, course player, progress | Have | 7 |
| Learning | Course announcements and lesson Q&A | New | 7 |
| Assessment | Quizzes, assignments, trainer grading | Have | 8 |
| Assessment | Timed exams, integrity log, certificates, QR verification | Have | 8 |
| Practice | Practice Arena, points, streaks, leaderboards | Have | 8 |
| 30-Day | Chip board, capstone by two assessors | Have | 8 |
| Payments | Manual bKash or bank transfer with staff confirmation | New | 9 |
| Payments | SSLCommerz, invoices, refunds, coupons | Have | 9 |
| Messages | Email through SMTP, daily job | Adapt | 10 |
| Messages | Sign-in rate limit that works on several servers | New | 10 |
| Operations | CRM, clients, projects, batches, CMS, finance | Have | 11 |
| Security | Headers and CSP, admin two-factor sign-in, dependency audit, full review | New | 12 |
| Deploy | Vercel with domain; VPS runbook | New | 13 |
| Launch | Real content, legal pages, monitoring, go-live check | New | 14 |

Not planned yet: SMS and WhatsApp reminders, corporate team dashboards, client portal, course bundles, HR calculators.

## Blocks

Each block finishes, including its security checks and tests, before the next one starts. A block that waits on the owner, such as for an account, is marked so in the tracker.

| # | Block | Done when |
|---|---|---|
| 0 | Architecture and tracker | This document and the tracker exist |
| 1 | Access control (RBAC) | Every page, action, API route and file read checks a permission; trainers see only their own courses; audit log works; tests pass |
| 2 | Data layer on Supabase | The app runs on the owner's Supabase project; its API is locked; a backup is restored once |
| 3 | File storage | Uploads go to a private Supabase bucket and only permitted people can read them |
| 4 | Course structure | A course can be built in the IBM-style format and completes by its rules |
| 5 | Video with Bunny | Staff upload in the portal; learners watch signed, domain-locked video; progress counts |
| 6 | Live classes | A class can be scheduled, joined, reminded, attended and recorded |
| 7 | Learner experience | A learner can enrol, learn, ask questions and finish a course on a phone |
| 8 | Assessment and certificates | Quizzes, grading, exams and certificates work with the new course format |
| 9 | Payments | A learner can pay by bKash or bank, staff confirm it, access opens |
| 10 | Messages and jobs | Emails and the daily job work on Vercel; the rate limit holds across servers |
| 11 | Operations portal | Admin pages fit the roles and the new course features |
| 12 | Security review | Checklist in the tracker passes with no open high-risk item |
| 13 | Deploy | The site runs on its domain over HTTPS, with the VPS route documented |
| 14 | Launch readiness | One real course with a live class runs end to end with real people |
