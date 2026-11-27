# Deploying HRCraft on AWS EC2

## The architecture

```
Visitors ── HTTPS ──> EC2 (Docker: Caddy + Next.js app)
                        │
                        ├── RDS PostgreSQL     users, payments, certificates
                        ├── S3 (private)       assignments, client documents
                        ├── SES                email
                        └── SSLCommerz         payments
Lesson video ─────────> Bunny Stream or similar, never from EC2
```

| Piece | Choice | Why |
|---|---|---|
| Region | `ap-south-1` (Mumbai) | Likely the lowest latency to Dhaka. Measure from a Bangladeshi network before you commit, and compare with Singapore. |
| App server | EC2 `t3.small`, Ubuntu 24.04, 30 GB gp3 | Enough to launch. Move to `t3.medium` if CPU credits run low. |
| Database | RDS PostgreSQL `db.t4g.micro`, 20 GB | Automated backups and point-in-time restore. Certificates and payment records cannot be recreated, so this should not live only on the EC2 disk. |
| HTTPS | Caddy | Gets and renews certificates by itself. |
| Images | ECR, built by GitHub Actions | A Next.js build needs more memory than a small server has. |
| Server access | Systems Manager (SSM) | Port 22 stays closed, and there are no SSH keys to lose. |

**Rough monthly cost:** about USD 40-55 at launch: EC2 about 16, RDS about 15-20, disk and backups about 5, public IP about 4, plus small amounts for S3 and SES. These are estimates, so confirm them in the [AWS Pricing Calculator](https://calculator.aws/). Video hosting is separate and depends on watch hours.

### Why EC2 and not Amplify?

The research document suggested Amplify. EC2 is a sound choice for this product: exams, uploads, daily reminders and payment callbacks all sit happily in one long-running server, and the bill is predictable. The trade-off is that you own patching and uptime. Automatic security updates, health checks and RDS reduce that work but do not remove it.

**Two things to know if you ever run more than one server:** the login rate limiter and the page cache live in each server's memory. One instance is fine for a long way. Moving to several means adding Redis first.

### Put video somewhere else

Do not serve lesson video from EC2. It would eat your bandwidth budget and stall the app for everyone else. Recommended: **Bunny Stream**, which is cheap, adapts to slow connections and can restrict playback to your domain. Paste its embed link into a lesson's Video URL field. Vimeo and YouTube links also work, but note that an unlisted YouTube video can be watched by anyone who has the link.

### Your data and Bangladeshi law

The Personal Data Protection Ordinance 2025 applies to you, and sources conflict on whether some data must stay inside Bangladesh. The government has said it does not mandate localisation, while some legal commentary points to obligations in the amended text. AWS has no Bangladesh region. **Ask your lawyer to confirm that hosting learner data in Mumbai is acceptable before launch.**

---

## Step by step

Everything below happens in your own AWS account, using the [AWS console](https://console.aws.amazon.com/) or the CLI. Budget about half a day.

### 1. Secure the account

1. Turn on MFA for the root user, and create a separate admin user for daily work.
2. In **Billing**, create a budget alert at USD 75 a month, so a mistake cannot quietly become a large bill.

### 2. Network and security groups

Use the default VPC to start. Create two security groups:

| Group | Inbound rules |
|---|---|
| `hrcraft-web` | TCP 80 and 443 from anywhere, UDP 443 from anywhere. **Nothing on port 22.** |
| `hrcraft-db` | TCP 5432 **only** from `hrcraft-web` |

### 3. Database

Create **RDS PostgreSQL 17**, `db.t4g.micro`, 20 GB gp3, in group `hrcraft-db`:

- Public access: **No**
- Automated backups: at least **7 days**
- Deletion protection: **On**
- Initial database name: `hrcraft`

Save the endpoint and password in a password manager.

### 4. Storage and images

1. **S3:** create `hrcraft-uploads-prod`, with **Block all public access on** and versioning on.
2. **ECR:** create two private repositories, `hrcraft` and `hrcraft-migrator`.

Learner uploads stay private and are served through the app's permission checks. For public images such as course covers and client logos, create a second bucket behind CloudFront (hostnames ending in `.cloudfront.net` and `.amazonaws.com` are already allowed by the app).

### 5. Server

1. Create an IAM role for EC2 with:
   - `AmazonSSMManagedInstanceCore`
   - `AmazonEC2ContainerRegistryReadOnly`
   - An inline policy allowing `s3:GetObject` and `s3:PutObject` on `arn:aws:s3:::hrcraft-uploads-prod/*`
2. Launch **Ubuntu 24.04**, `t3.small`, 30 GB gp3, with group `hrcraft-web`, that role, no key pair, and **IMDSv2 required**.
3. Allocate an **Elastic IP** and attach it.
4. Connect through **Session Manager**, then upload and run the setup. The simplest way to get the files there is to clone your repository on the server, or paste them in:

```bash
sudo bash deploy/server-setup.sh
sudo cp deploy/docker-compose.prod.yml /opt/hrcraft/docker-compose.yml
sudo cp deploy/Caddyfile deploy/deploy.sh /opt/hrcraft/
sudo cp deploy/env.production.example /opt/hrcraft/.env
sudo nano /opt/hrcraft/.env      # fill in every value
sudo chmod 600 /opt/hrcraft/.env
```

### 6. Domain

Point `hrcraft.com` and `www.hrcraft.com` at the Elastic IP with A records. Do this before the first deploy, because Caddy needs DNS working to get its certificate.

### 7. Email

In **SES**, verify your domain with the DKIM records it gives you, create SMTP credentials and put them in `.env`. New SES accounts start in a sandbox that can only send to verified addresses. **Request production access a few days before launch**, since approval is not instant.

### 8. GitHub deployment

1. Put the code in a private GitHub repository. Check that `.env` is not included, as `.gitignore` already excludes it.
2. In IAM, add GitHub as an OIDC identity provider (`token.actions.githubusercontent.com`), and create a role that only your repository can assume, allowing:
   - ECR push to the two repositories
   - `ssm:SendCommand` on that instance and on the `AWS-RunShellScript` document
   - `ssm:GetCommandInvocation`
3. In the repository, go to **Settings > Secrets and variables > Actions > Variables** and add `AWS_REGION`, `AWS_ROLE_ARN`, `ECR_REGISTRY`, `EC2_INSTANCE_ID` and `SITE_URL` (`https://hrcraft.com`).

Pushing to `main` now tests, builds and deploys.

> **First-run note.** The Docker image has not been built yet. Docker Desktop would not start on the development machine, so the Dockerfile and compose file were checked for syntax only. The app itself was fully tested in the same standalone mode the image runs. Expect the first GitHub Actions run to be where any Dockerfile mistake shows up.

### 9. First deploy and seed

After the first deploy succeeds, create the admin account and load the draft content, once:

```bash
cd /opt/hrcraft
sudo docker compose run --rm migrate npx tsx prisma/seed.ts
```

Then remove `SEED_ADMIN_PASSWORD` from `.env`. Confirm `SEED_DEMO` is `false`. It would otherwise create demo logins with known passwords.

### 10. Monitoring and backups

- Set an external uptime check on `https://hrcraft.com/api/health`. UptimeRobot has a free plan.
- Add CloudWatch alarms for EC2 status checks, EC2 CPU credits and RDS free storage.
- **Test a restore.** Restore an RDS snapshot to a temporary instance once before launch, then delete it. A backup you have never restored is only a hope.

---

## Before you take real money

### Payments

1. Apply for a live store at [SSLCommerz](https://sslcommerz.com/). They will review your site, so the privacy, terms and refund pages must be live and your business details must be filled in under **Admin > Site content**.
2. With `SSLCOMMERZ_SANDBOX="true"`, make one test payment on the live domain, using their sandbox cards. Confirm that:
   - The order turns paid and access opens
   - The IPN arrives even if you close the browser on the bank's page (set the IPN URL to `https://hrcraft.com/api/payments/sslcommerz/ipn` in their panel)
3. Switch to `SSLCOMMERZ_SANDBOX="false"`, restart, make one small real payment, then refund it.

> **Not yet tested against the real gateway.** The SSLCommerz code follows their published v4 documentation and is covered by tests for forged and altered results, but it has only run against a local stand-in. Step 2 is its first real test, so do not skip it. Refunds are also not automated: approving one in the admin portal records it, and your team sends the money back in the SSLCommerz panel.

### Content

- [ ] Have a Bangla speaker review the translations, including the legal pages
- [ ] Before claiming the certificate is accredited or recognised by any body, get that in writing. The site makes no such claim today
- [ ] Have your lawyer review the privacy, terms and refund pages. The refund periods in particular are my suggestions and are promises you will be held to
- [ ] Have an HR expert review the starter question bank, then publish it in **Question bank**
- [ ] Confirm the current status of the Labour Act amendments against the official gazette before publishing anything that cites them
- [ ] Set real prices: 30-Day program (Site content), exam fee, courses and SME plans
- [ ] Replace the starter 30-day lesson text and add videos
- [ ] Add real testimonials, client logos and numbers, with permission. These sections stay hidden until you do
- [ ] Add your trainers' real profiles under **People**, with a profile address so their author pages exist
- [ ] Add real photos of your own sessions, office and trainers. The site currently uses stock team photos and photos of Dhaka, listed in [IMAGE-CREDITS.md](IMAGE-CREDITS.md). None of them show HRCraft's people or clients, so replace the team photos first

### Search

- [ ] Add the site to Google Search Console and Bing Webmaster Tools, and submit `https://hrcraft.com/sitemap.xml`
- [ ] Create a Google Business Profile, keeping the name, address and phone identical everywhere
- [ ] Set `GA_ID` in GitHub and redeploy to turn on Google Analytics. It loads only after a visitor agrees

---

## Day-to-day

```bash
# Logs
cd /opt/hrcraft && sudo docker compose logs -f app

# Roll back to an earlier release (the tag is the Git commit SHA)
sudo bash /opt/hrcraft/deploy.sh <previous-sha>
```

**Rollback caveat:** rolling back swaps the code but does not undo database migrations. Write migrations that add rather than remove, then remove old columns in a later release, so that the previous version still runs.

### If the site is getting slow

1. Check **CPU credits**. If they are running out, move to `t3.medium`.
2. Check RDS CPU and connections. The app opens up to 10 per server by default (`DATABASE_POOL_SIZE`).
3. If traffic is mostly public pages, add CloudFront in front. When you do, update `clientIp()` in `src/lib/rate-limit.ts`, because the last forwarded address will then be CloudFront's, not the visitor's. Set Caddy's `trusted_proxies` too.
