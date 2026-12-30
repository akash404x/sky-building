# Sky Building — Smart Living. Smarter Management.

A production-oriented residential rental property management platform built with Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, and PostgreSQL.

## Overview
Sky Building digitally manages a private residential rental property where each room has an individually fixed monthly rent and variable monthly electricity charges calculated from verified sub-meter readings.

## Key Features
- **Public Website**: Building overview, facilities, gallery, live publicly-available rooms, and rate-limited room enquiry form.
- **Owner / Admin Portal**: KPI analytics dashboard, Recharts visualizations, Digital Building Map, room & floor management, tenant onboarding, electricity meter readings, automatic monthly billing engine, offline/online payment tracking, PDF receipts with QR verification, security deposit settlements, expenses, Excel/CSV exports, financial audit ledger, messaging, announcements, complaints, private document vault, visitors, calendar, activity logs, backup status, and system health.
- **Tenant Portal**: Mobile-first dashboard with bottom navigation, current bill breakdown, Demo/Razorpay payment flow, electricity history, verifiable PDF receipts, deposit status, direct owner messaging, complaints, notices, and visitor pre-approval.
- **Staff Portal**: Scoped access for entering monthly meter readings and updating maintenance tasks without access to financial records.

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Lucide Icons, Recharts, Zod.
- **Backend & Database**: Next.js Server Components, Server Actions, Route Handlers, Prisma ORM, PostgreSQL (local PGlite socket server or Docker Compose for dev; Supabase PostgreSQL for production).
- **Auth & Security**: HTTP-only signed JWT session cookies (`jose` + `bcryptjs`), server-side RBAC, IDOR checks, rate limiting, audit logging.
- **Payments**: Razorpay server-side integration + clearly labelled `DEMO ONLY` local payment simulator (blocked in production).
- **Documents & Exports**: Server-side PDF receipts (`pdfkit` + `qrcode`), Excel (`.xlsx` via `exceljs`), CSV.

## Prerequisites
- Node.js 20+ (tested on Node v24.15.0)
- npm 10+
- Optional: Docker Desktop (for Docker PostgreSQL) or Supabase account (for production)

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   ```
   *(The default `.env` works out-of-the-box with the local PostgreSQL server.)*

3. **Start local PostgreSQL**:
   Option A — Built-in local PGlite PostgreSQL server (no Docker required):
   ```bash
   npm run db:local
   ```
   Option B — Docker Compose:
   ```bash
   docker compose up -d postgres
   ```

4. **Push schema and seed demo data** (in a second terminal):
   ```bash
   npm run db:push
   npm run db:seed
   ```

5. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Local Demo Credentials
| Role | Email | Password |
|---|---|---|
| Super Admin (Owner) | `admin@skybuilding.local` | `Admin@123` |
| Tenant A (Room F01) | `tenant.a@skybuilding.local` | `Tenant@123` |
| Staff | `staff@skybuilding.local` | `Staff@123` |

To reset local demo data at any time (blocked in production):
```bash
npm run db:reset:demo
```

## Scripts
- `npm run dev` — Start Next.js dev server
- `npm run build` — Production build
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript compiler check
- `npm test` — Run Vitest unit, security, and acceptance tests

## Documentation
See `docs/` for detailed guides:
- `docs/ARCHITECTURE.md`
- `docs/DATABASE_SCHEMA.md`
- `docs/API.md`
- `docs/DEPLOYMENT.md`
- `docs/BACKUP_AND_RECOVERY.md`
- `docs/SECURITY.md`
- `docs/TESTING.md`
- `docs/ADMIN_GUIDE.md`
- `docs/TENANT_GUIDE.md`
- `docs/MAINTENANCE.md`
- `docs/KNOWN_LIMITATIONS.md`
