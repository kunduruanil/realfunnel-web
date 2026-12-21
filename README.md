# RealFunnel Web

One website, two consoles:

| Login | Who | Backend | Sign-in |
|---|---|---|---|
| **Builder Admin** (`/admin`) | Builder admins and managers | Admin API (port 8200) | Mobile number + OTP (or password); optional organization code |
| **Platform console** (`/platform`) | RealFunnel platform owner only | Platform API (port 8100) | `sales@realfunnel.org` + emailed 6-digit code, on every login |

The home page (`/`) has a button for each. Next.js 16 (App Router), React 19, Tailwind 4, deployed on Vercel.

The public website for www.realfunnel.org lives in [`website/`](website/README.md) as a separate app and Vercel project.

## How it talks to the APIs

The browser never calls the APIs directly. It calls this site at `/api/admin/*` and `/api/platform/*`; route handlers
(`src/app/api/*/[...path]/route.ts`, `src/lib/proxy.ts`) forward each request to `ADMIN_API_URL` or `PLATFORM_API_URL`.
So there is no CORS setup, and an `https` site can use an `http` API server. The variables are read per request:
change them in Vercel and redeploy is not needed.

Login tokens live in the browser: the admin login in `localStorage`, the platform login in `sessionStorage` (closing
the tab logs out; the Platform API also expires it after 4 hours). A `401` from an API clears the login and returns to
its login page.

## Screens

**Builder Admin** (phase 1, the 60-endpoint sales CRM core)

- Executive Dashboard: leads, conversion, units sold and value, upcoming visits; new leads per day; leads by source and stage; inventory split; token holds; sales team leaderboard. Filter by venture and 7/30/90 days.
- Lead Sources & Ads: 11 sources; per source the connections (Business Manager, MCC, builder profile…), their accounts mapped to a venture, and the reps who get those leads.
- Lead Routing Rules: ordered if/then rules (source, venture, property type, budget → one rep or a rotating team) with a "test a lead" preview.
- Ventures & Inventory: plots, apartments and villas. Inventory grid by tower and floor (status colours), unit drawer to edit price, size, facing, status. Add units by range (e.g. tower C, floors 1–6, flats 1–4) or one by one, CSV/Excel upload with a dry-run check, bulk price change (set / add / percent, by selected units or filters) with a preview, venture rate card and price summary.
- Sales Team & Access: add people (only these numbers can get an OTP in the mobile CRM), roles, venture access, and remove access in one tap.
- Clients & Payments: builder companies, their Razorpay account and document storage.
- Audit Log and My Profile (details, password).

**Platform console**

- Overview & Services: health of the Mobile CRM, Admin and Platform APIs; control-plane database (`realfunnel_platform_test` in dev, `realfunnel_platform` in production) and its migration; platform bucket.
- Organizations: create (own Postgres database and role, pool by plan, first admin, S3 bucket), plan and pool changes, health check, suspend, activate, delete.
- Platform Config & Storage: the `platform_configs` table (plain and encrypted secret values) and the platform bucket, with config snapshots written to it on every change.
- Platform Audit: logins, organization and config changes.

## Run locally

```bash
cp .env.example .env.local          # API addresses
npm install
npm run dev                         # http://localhost:3000
```

Start the APIs from `realfunnel-crm-api` first (seeded database: admin `+919876500999`, OTP `123456`):

```bash
uvicorn admin_api.main:app --port 8200
EMAIL_DRIVER=console uvicorn platform_api.main:app --port 8100   # login code is printed in this log
```

Checks before a commit: `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Secrets

This site holds no secrets: Vercel stores only the two API addresses (`ADMIN_API_URL`, `PLATFORM_API_URL`), and the
browser never sees them. Login tokens come from the APIs at run time. If a server-side secret is ever needed, add it in
Vercel (Project → Settings → Environment Variables, type **Sensitive**), never in a committed file and never with a
`NEXT_PUBLIC_` prefix, which ships the value to every browser. Backend secrets live in AWS Secrets Manager
(`realfunnel-crm-api` → `docs/secrets.md`). The **Secret scan** GitHub Action (gitleaks) fails any push that adds one.

## Deploy on Vercel

The Vercel project is linked to this repository: every push to `main` deploys to production, other branches get a
preview URL. Environment variables (Project → Settings → Environment Variables):

| Variable | Example |
|---|---|
| `ADMIN_API_URL` | `http://54.79.114.35:8200` (dev EC2) or `https://admin-api.realfunnel.org` |
| `PLATFORM_API_URL` | `http://54.79.114.35:8100` or `https://platform-api.realfunnel.org` |

The API servers must be reachable from the internet on those ports (security group). Use HTTPS on the APIs before real
data: the proxy hides the API from the browser, but the hop from Vercel to the API should still be encrypted.
