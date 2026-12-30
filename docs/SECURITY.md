# Security Architecture

- **Authentication**: Passwords hashed with `bcryptjs`; sessions stored in `httpOnly`, `sameSite=lax` signed JWT cookies (`HS256`).
- **Authorization & IDOR Prevention**: Every protected route and server action checks `requireRoles(...)` and `assertTenantAccess(...)`.
- **Payment Integrity**:
  - `PAYMENT_PROVIDER="simulator"` is strictly blocked when `NODE_ENV === "production"`.
  - Razorpay orders and signatures are verified server-side with `crypto.timingSafeEqual`.
  - Webhooks are deduplicated using `GatewayEvent.eventId`.
- **Rate Limiting**: Applied to `/api/auth/login` and `/api/enquiries`.
- **Private Storage**: Uploaded documents are validated for MIME type and size (max 10 MB) and served only through authenticated endpoints.
