This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Authentication Storage

The COMET account system stores users in Postgres when one of these environment variables is available:

```bash
DATABASE_URL
POSTGRES_URL
POSTGRES_PRISMA_URL
```

On startup, the app creates a `comet_users` table if it does not already exist. Local development falls back to `.data/users.json` when no database URL is configured.

Set `AUTH_SECRET` in every Vercel environment that serves authenticated routes.

Account roles are separated:

- Public users use `/login`, `/signup`, and `/account`.
- Staff users use `/staff/login`, `/staff/signup`, and `/staff`.
- Staff group areas are isolated:
  - `/staff/entertainers` requires a `COMET ENTERTAINERS` staff account.
  - `/staff/develops` requires a `COMET DEVELOPS` staff account.
  - `/staff/board` requires a `COMET 이사회` account.

Staff signup requires the matching group code. If a group code is not configured, signup for that staff group is disabled while staff login pages remain available.

Staff who need a signup code can use `/contact?type=staff-code` to send a staff signup code request through the contact form.

## Security Dashboard

`/security` runs hourly, non-intrusive security checks (TLS/certificate expiry, HTTP security headers, sensitive file exposure, DNS/DMARC/SPF status, dangling CNAME) against the COMET PRODUCTION domains listed in `src/lib/security/targets.ts`, and stores results in `comet_security_scans` (or `.data/security-scans.json` locally). The page itself is restricted to `COMET 이사회` accounts and includes a manual "지금 다시 스캔" button.

Set `CRON_SECRET` in every Vercel environment so `vercel.json`'s hourly cron (`/api/security/scan`) can authenticate — Vercel automatically sends `Authorization: Bearer $CRON_SECRET` on cron-triggered requests once that variable is set.

`vercel.json` crons only run on Vercel. A self-hosted (Docker) deployment needs its own hourly scheduler that calls `/api/security/scan` with the same bearer header.

## Status Page and Developer Portal

`/status` is a public page showing live availability and response time for the services listed in `src/lib/status/services.ts` (refreshed every 30 seconds while open, via the public `/api/status`, with probes cached for 15 seconds) and project status from `src/data/developers.ts`. No uptime history is stored and no alerts are sent.

`/staff/portal` is an internal page for `COMET DEVELOPS`, `COMET Dev.`, and `COMET 이사회` accounts. It shows the same status plus internal links.

`/portal` is where people who borrow a COMET PRODUCTION domain for development register with the developer portal (a COMET account is required). `COMET 이사회` and `COMET DEVELOPS` accounts are exempt. Only `COMET 이사회` accounts can see the applications and approve, reject, or revoke them on `/staff/portal`. Registration is a record and a review step only — it does not technically block unregistered use of a domain. Applications are stored in the `comet_developer_applications` table (or `.data/developer-applications.json` without a database).

## Security Scans

`/security` is visible to `COMET 이사회` only. The standard scan (TLS, security headers, exposed files, DNS) runs hourly and on demand. The deep scan (on demand) also checks CVEs: this app's production npm packages against OSV.dev, the Node.js runtime against nodejs.org data, and server software versions that the targets disclose against NVD, flagging entries in the CISA KEV catalog. Only software names and versions are sent out. `NVD_API_KEY` is optional. The package check does not cover services built from other codebases.

Staff codes are separated by staff group and should be configured as server-side environment variables:

```bash
STAFF_CODE_ENTERTAINERS
STAFF_CODE_DEVELOPS
STAFF_CODE_COMET_BOARD
STAFF_ALLOWED_EMAILS_ENTERTAINERS
STAFF_ALLOWED_EMAILS_DEVELOPS
STAFF_ALLOWED_EMAILS_COMET_BOARD
```

Board signup requires both `STAFF_CODE_COMET_BOARD` and an email included in `STAFF_ALLOWED_EMAILS_COMET_BOARD` (comma, space, or newline separated). Optional allow-lists can also be configured for `STAFF_ALLOWED_EMAILS_ENTERTAINERS` and `STAFF_ALLOWED_EMAILS_DEVELOPS`.

Staff accounts are created with the group initial code. After signup, a staff user can change their personal staff code in `/staff/settings`; staff login then requires the updated personal code. If a staff user forgets the personal code, an authorized board account can use `/staff/reset-code` to reset the account back to the group initial code.
