# Deployment Guide (Vercel + Supabase + Razorpay + Resend)

## 1. Supabase Setup
1. Create a Supabase project (Region: Mumbai `ap-south-1` recommended for India).
2. Copy `DATABASE_URL` (Session/Transaction pooler) and `DIRECT_URL` (direct connection for Prisma migrations).
3. Create a **private** storage bucket named `sky-building-private`.

## 2. Environment Variables (Vercel)
Configure all variables from `.env.example` in Vercel Project Settings:
- `NODE_ENV=production`
- `AUTH_SECRET=<32+ char random secret>`
- `PAYMENT_PROVIDER=razorpay`
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM`
- `CRON_SECRET=<secure random secret>`

## 3. Database Migration
```bash
npx prisma db push
```

## 4. Scheduled Jobs
Configure external cron (e.g., GitHub Actions or Vercel Cron) to `POST` with `Authorization: Bearer $CRON_SECRET`:
- `/api/cron/monthly-billing` (monthly on the 1st)
- `/api/cron/reminders` (daily)
