# Testing HRCraft on your computer

Everything here runs on this computer only. Nothing goes to AWS or any online database, and the site cannot be seen from the internet. Keep testing here until you are happy, then follow [DEPLOY-AWS.md](DEPLOY-AWS.md).

## Start and stop

Open a terminal in the project folder, then:

| What you want | Command |
|---|---|
| Start the site | `npm run dev`, then open <http://localhost:3000> |
| See every page, one click each | Open <http://localhost:3000/en/preview> |
| Open the admin portal | Click **Admin portal** in the black bar on any page, then **Sign in as Admin** |
| Stop the site | Press `Ctrl+C` in that terminal |
| Delete all test data and start clean | Stop the site, then `npm run dev:reset` |

`npm run dev` starts its own private database with sample data, so nothing else has to be installed or running. The very first run takes about a minute to prepare it. The first time you open each page also takes a few seconds, because development mode builds it on demand. Your test data is kept between runs until you reset it, or until a code update changes the database layout. The sample data is then rebuilt automatically, so anything you added in preview mode is lost.

The black bar at the top of every page means you are in this preview mode. It never appears on the live site.

## Connecting a real database

1. In `.env`, set `UI_PREVIEW="false"` and point `DATABASE_URL` at your database
2. Run `npx prisma migrate deploy`, then `npm run db:seed`
3. Run `npm run dev`

The bar and the All pages index disappear, and the site uses your database. No code changes are needed. To go back to the sample data, set `UI_PREVIEW="true"`. If you have PostgreSQL installed, `npm run local` runs the site against a separate local copy, with no sample activity, the same way the live site would start.

## Test logins

| Role | Email | Password | Where they go |
|---|---|---|---|
| Admin | `admin@hrcraft.com` | `Admin-HRCraft-2026!` | `/admin` |
| Manager | `manager@hrcraft.test` | `Demo-Manager-2026` | `/admin` |
| Trainer | `trainer@hrcraft.test` | `Demo-Trainer-2026` | `/admin` |
| Assessor | `assessor@hrcraft.test` | `Demo-Assessor-2026` | `/admin` |
| Learner | `learner@hrcraft.test` | `Demo-Learner-2026` | `/en/dashboard` |

In preview mode the sign-in page lists these accounts, one click each. If you are signed in as the learner and open `/admin`, it offers the same list so you can switch. Managers run leads, clients, batches and orders, but see no finance totals, roles or site settings. Trainers see only their own courses, batches, project tasks and learners' work. The full table is in `src/lib/rbac.ts`, and every sensitive change is listed under **Admin > Audit log**.

You can also create new accounts on the sign-up page. On a production build (`npm run build` then `npm start`), more than ten sign-in attempts a minute are blocked on purpose, so if you see that message, wait a minute. Browser tests switch this off with `AUTH_RATE_LIMIT=off`, which only works on localhost.

## What is pretend during local testing

- **Payments:** checkout opens a test page where you choose success or failure. No money moves, and you can use it freely.
- **Email:** nothing is sent. Each email, including password reset links, is printed in the terminal window.
- **Content:** courses, trainers, prices, posts and venues are samples. Real content goes in through the admin portal.
- **The certificates are real in format only:** a certificate issued here exists only on this computer.

## Checklist

### First look
- [ ] Home, consultancy, courses and 30-Day pages look right on a laptop
- [ ] The same pages look right on a phone (in Chrome, press `F12`, then the phone icon)
- [ ] Switch to Bangla from the header, and check the wording reads naturally
- [ ] Turn on your computer's dark mode and check that everything stays readable

### Winning clients
- [ ] Book a free HR check at `/en/book`, then find the lead under **Admin > Lead pipeline**
- [ ] Move that lead to the next stage
- [ ] Ask for a proposal from any consultancy service page
- [ ] Download a template at `/en/templates`
- [ ] Complete the HR health check at `/en/health-check`

### Learners
- [ ] Sign up as a new person and buy a course, choosing success on the test payment page
- [ ] Open a lesson, finish it, and download the invoice from **Orders**
- [ ] Try a payment and choose failure: no access should open
- [ ] Solve today's question at `/en/practice`, and see your points on the leaderboard

### 30-Day Certification
- [ ] Try Day 1 without an account at `/en/30-day-certification/day-1`
- [ ] Enrol as self-paced, then submit the Day 1 task and watch the chip turn blue
- [ ] Day 2 opens tomorrow by design. To test later days without waiting, ask for the dates to be moved forward

### Exam and certificate
- [ ] Book the online slot at `/en/certification-exam` and sit the exam from **Exams** in your dashboard
- [ ] If you pass, download the PDF certificate
- [ ] Check its ID at `/en/verify`
- [ ] As admin, revoke it, then check that the verify page says so

### Classroom batches
- [ ] Reserve a seat at `/en/offline-courses` without signing in, and open the QR ticket
- [ ] As admin, check that person in under **Batches**

### Admin
- [ ] Publish a blog post, and check that it appears on the site
- [ ] Change the phone, email and address under **Site content**, and check the footer
- [ ] Edit a course price, and check the course page
- [ ] Approve a refund under **Orders and refunds**
- [ ] Create a project for a client under **Projects and audits**, add a task, and mark it done
- [ ] Enter a project's agreed fee and amount received, and check its due under **Finance**
- [ ] Assign a session to a trainer under **Trainer pool**, and mark the fee as paid
- [ ] Sign in as the manager: Finance, Trainer pool, Site content and Audit log must not appear
- [ ] Sign in as the trainer: Lead pipeline, Clients and Finance must not appear, and only their own courses and project tasks show
- [ ] Change someone's role under **People**, then find it under **Audit log**
- [ ] Sign in as the learner and try to open `/admin`: it must refuse

## Found something wrong?

Note the page address and what you expected to happen, plus a screenshot if it is about how it looks. A list like that is all that is needed to fix it.

## Before going online

Local testing cannot cover these. They are the first things to test after deployment, and [DEPLOY-AWS.md](DEPLOY-AWS.md) walks through each one:

- A sandbox payment through the real SSLCommerz gateway
- Real emails through Amazon SES
- File uploads to Amazon S3
- The Docker image, which has not been built yet
