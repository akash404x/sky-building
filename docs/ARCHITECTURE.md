# Architecture Overview

Sky Building is a monolithic full-stack Next.js App Router application backed by PostgreSQL via Prisma ORM.

```mermaid
flowchart TD
  Client["Browser / Mobile PWA"] --> NextApp["Next.js App Router (SSR + Client)"]
  NextApp --> PublicPages["Public Website (/, /available-rooms, /contact)"]
  NextApp --> AdminPortal["Owner / Admin Portal (/admin/*)"]
  NextApp --> TenantPortal["Tenant Portal (/tenant/*)"]
  NextApp --> StaffPortal["Staff Portal (/staff/*)"]
  NextApp --> API["API Route Handlers (/api/*)"]
  AdminPortal --> Services["Domain Services (billing, payment, receipt, deposit)"]
  TenantPortal --> Services
  API --> Services
  Services --> Prisma["Prisma ORM (PostgreSQL)"]
  Services --> Storage["Private Storage (Local Vault / Supabase Storage)"]
  Services --> Razorpay["Payment Provider (Simulator in Dev / Razorpay in Prod)"]
  Services --> Email["Email Provider (Local Preview / Resend in Prod)"]
```

## Key Architectural Principles
1. **Exact Monetary Arithmetic**: All monetary values are stored in integer **paise** (`1 INR = 100 paise`).
2. **Server-Side Authorization**: Every Server Action and API route validates session identity and role via `requireRoles` and `assertTenantAccess`.
3. **Append-Oriented Financial Ledger**: Published bills and captured payments append immutable `FinancialLedger` and `AuditLog` entries.
