# Going live on Vercel and Supabase

This is the route for the live site: Supabase holds the database and private files, Vercel runs the site on your domain. Every live setting is in one file on your computer, `.env.vercel`. It is never committed, and `.env` (for local testing) never points at the live database, so tests on this computer cannot change live data.

## Before you start

- **Vercel plan.** Vercel Hobby (free) is for non-commercial use only, and selling courses counts as commercial. A site that takes payments needs Vercel Pro (USD 20 a month). You can launch on Hobby while nothing is sold, but switch before the first sale.
- **Payments.** Online payment is not connected yet (Block 9). Until it is, paid checkout shows "The payment gateway did not respond". Free items and 100% coupons work.
- **Email.** Without SMTP settings, password-reset and receipt emails are only written to the Vercel log, so nobody can reset a forgotten password. Set SMTP before real learners sign up.
- **Backups.** Supabase Free has no automatic backups. Run `npm run supabase -- backup` at least weekly, or move to Supabase Pro.

## 1. Fill in `.env.vercel`

The file already holds the Supabase keys and fresh secrets. Fill the lines marked **FILL**:

| Setting | Where to get it |
|---|---|
| `DATABASE_URL` | Supabase → **Connect** (top bar) → **Transaction pooler** (port 6543). Put your database password in place of `[YOUR-PASSWORD]`. |
| `DIRECT_URL` | Same dialog → **Session pooler** (port 5432), with the same password. |
| `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_URL` | Your domain, like `https://example.com`. Both the same, with no slash at the end. |
| `SEED_ADMIN_EMAIL` | An email address you own. The first admin account uses it. |

If your database password has symbols like `@ # / ?`, reset it in **Project Settings → Database** to letters and digits only. Symbols break the connection string.

`SEED_ADMIN_PASSWORD` is generated. Use it to sign in the first time, then change it on the site.

## 2. Set up the database (from this computer)

```
npm run supabase -- setup
```

This does four things, and stops at the first problem:

1. **migrate:** creates every table (Prisma migrations), then locks Supabase's automatic REST API out of them. Row level security goes on for every table, and the API roles lose all rights. The site still works, because it connects as the database owner.
2. **storage:** creates the private bucket `hrcraft-private` for assignments, challenge files and client documents (10 MB per file, allowed file types only).
3. **seed:** creates the admin account and the 30-day curriculum. It never adds demo data or demo logins.
4. **verify:** checks the site's own connection (TLS with Supabase's certificate checked), row level security on every table, no API rights, no demo logins, and, from outside with the public anon key, that the REST API returns no data and private files cannot be opened.

You can run any step alone (`npm run supabase -- verify`). Every step is safe to run again.

Also in Supabase: **Project Settings → Data API**: turn the Data API off if your plan shows the switch. The site does not use it, and the lockdown already stops it from returning data.

## 3. Create the Vercel project

1. Put the code in a private GitHub repository and import it in Vercel, or run `npx vercel` in this folder. `.vercelignore` keeps `.env` files, local data and the Word documents out of the upload.
2. **Settings → Environment Variables → Import .env**: choose `.env.vercel`, environment **Production**. You can remove `DIRECT_URL`, `SUPABASE_ANON_KEY` and `SEED_ADMIN_PASSWORD` from Vercel afterwards; only this computer needs them.
3. **Settings → Functions → Region**: the region nearest your Supabase project (`vercel.json` uses Tokyo, `hnd1`, because the Supabase project is in ap-northeast-1). Singapore is `sin1`, Mumbai `bom1`.
4. Deploy. On start the site checks its settings. If a secret is weak, a URL is not https, or the database points at localhost, it refuses to start and the Vercel log lists every `[env]` problem.

## 4. Connect the domain

**Settings → Domains → Add**, then make the DNS records Vercel shows at your domain registrar. Add both `example.com` and `www.example.com`. Sign-in accepts requests from both.

If the domain changes later, update `NEXT_PUBLIC_SITE_URL` and `BETTER_AUTH_URL` in Vercel and redeploy.

## 5. Check the live site

- `https://your-domain/api/health` shows `{"status":"ok"}`
- Sign in as the admin, change the password, open **Admin → Audit log**
- Sign up as a new learner in a private window, then sign out
- Upload a file in the admin client documents, then download it
- Vercel → **Settings → Cron Jobs** lists `/api/cron/daily` at 01:00 UTC (07:00 in Dhaka). Click **Run** once; the log should show status 200.

## Backups and restore

```
npm run supabase -- backup                                  # writes backups/hrcraft-<date>.dump
npm run local                                               # in another terminal: starts the local copy
npm run supabase -- restore-check backups/<that file>.dump  # restores it locally and compares row counts
```

Keep the `backups` folder somewhere safe, such as an encrypted drive. It holds learners' personal data.

## What protects the live site

| Risk | Protection |
|---|---|
| Someone reads the database through Supabase's public API | Row level security on every table, API roles hold no rights, checked by `verify` |
| Traffic between Vercel and Supabase is read or changed | TLS with Supabase's root certificate pinned (`src/lib/supabase-ca.ts`) |
| Password guessing | 10 sign-in attempts a minute per address, 5 sign-ups and 5 reset emails per 10 minutes, counted in the database so all Vercel servers share them |
| Form spam | Lead, newsletter, health check, coupon and checkout limits, also in the database |
| Signing up as an admin | The role field cannot be set at sign-up (tested) |
| Sign-in requests from other websites | Refused unless they come from your domain (tested: `INVALID_ORIGIN`) |
| Private files opened by the wrong person | Private bucket; every download checks the person's permission, and refusals answer "not found" |
| Secrets in the browser | Only `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_GA_ID` reach the browser; the site refuses to start if a secret gets a `NEXT_PUBLIC_` name |
| Guessing a guest's invoice link | Transaction IDs carry 80 random bits |
| A forgotten setting | Start-up check in `src/lib/env.ts` |
