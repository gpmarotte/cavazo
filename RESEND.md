Done — signup with email verification is implemented end to end, plus the Vercel email recommendation.
Recommended email service: Resend
Vercel functions can't send email directly, and SMTP sockets are a poor fit for serverless. Resend is the best default here:
- One HTTPS POST — no SMTP connection or worker to manage.
- Free tier: 3,000 emails/month (plenty for verification mail).
- Vercel Marketplace integration injects RESEND_API_KEY automatically.
- Simple domain verification with guided SPF/DKIM DNS records.
- Straightforward upgrade path to Postmark (best paid deliverability) or Amazon SES (cheapest at volume) — delivery is isolated behind one module.
Setup:
1. Create a Resend account and add your sending domain; add the DNS records Resend shows you.
2. In Vercel → Project → Environment Variables (or the Resend Marketplace integration):
RESEND_API_KEY=re_...
EMAIL_FROM=Cavazo <no-reply@yourdomain.com>
APP_URL=https://yourdomain.com
3. Redeploy.
Until the domain is verified, onboarding@resend.dev only delivers to the Resend account owner — fine for testing, not production.
Signup flow
Since you asked for email + name only, the password is chosen after verification:
1. /signup — name + email.
2. A single-use link is emailed: /signup/verify?token=… (24 h expiry).
3. That page asks for a password, then creates the account as CUSTOMER, marks the email verified, signs the user in, and redirects to the storefront.
4. Login rejects unverified accounts (Please verify your email before signing in).
The email is the login username throughout.
Security/privacy details:
- Pending signups live in an EmailVerificationToken row; no half-created User rows and passwordHash stays required.
- Only the SHA-256 hash of the token is stored; it's single-use and replaced on resend (1 request/minute per address).
- Signup responses are enumeration-safe: existing addresses get a "you already have an account" email instead of a verification link.
- Email scanners that prefetch links can't activate the account — the token is only consumed on the password form POST.
- The existing-user migration backfills emailVerifiedAt, so seeded admin/customer logins keep working.
Files
- Schema/migration: prisma/schema.prisma, prisma/migrations/20261201000000_email_verification/
- Logic: src/lib/signup-actions.ts, src/lib/verification.ts, src/lib/email.ts
- UI: src/app/[locale]/(auth)/signup/** (signup + verify pages), signup links on the login page and header
- Guards: src/proxy.ts, src/lib/actions.ts, prisma/seed.ts
- Docs/env: DECISIONS.md §11, AGENTS.md, .env.example
- i18n: both messages/en.json and messages/es.json
Verified
- npx tsc --noEmit, npm run lint, npm run build all pass.
- Migration applied and seed re-run locally.
- Smoke-tested token creation, email fallback logging, account activation, single-use enforcement, and duplicate-email rejection against the database.
Local testing without Resend: with no RESEND_API_KEY, the dev server logs the full verification email and link to the console, so you can complete signup immediately.
Possible follow-ups: a "resend verification email" button on login, IP-based rate limiting in addition to the per-address cooldown, and a cron cleanup for abandoned tokens.