# API Endpoints

| Endpoint | Method | Auth | Purpose |
|---|---|---|---|
| `/api/health` | `GET` | Public | Application & DB health check |
| `/api/auth/login` | `POST` | Public (rate-limited) | Email/password login, sets HTTP-only cookie |
| `/api/auth/logout` | `POST` | Authenticated | Clears session cookie |
| `/api/enquiries` | `POST` | Public (rate-limited) | Submit room enquiry & notify admin |
| `/api/payments/create-order` | `POST` | Admin / Owner Tenant | Create Simulator or Razorpay order |
| `/api/payments/verify` | `POST` | Admin / Owner Tenant | Verify signature/outcome & issue receipt |
| `/api/webhooks/razorpay` | `POST` | HMAC Signature | Idempotent Razorpay webhook handler |
| `/api/receipts/[id]` | `GET` | Admin / Owner Tenant | Generate & download PDF receipt |
| `/api/reports/export` | `GET` | Admin | Export bills, payments, or expenses (.xlsx/.csv) |
| `/api/documents/upload` | `POST` | Authenticated | Upload private document |
| `/api/documents/[id]` | `GET` | Admin / Owner Tenant | Download private document |
| `/api/cron/monthly-billing` | `POST` | `Bearer CRON_SECRET` | Idempotent monthly draft bill generation |
| `/api/cron/reminders` | `POST` | `Bearer CRON_SECRET` | Mark overdue bills & create reminders |
