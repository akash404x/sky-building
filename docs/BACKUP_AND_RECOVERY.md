# Backup & Disaster Recovery

> **Critical**: Neither a Git repository nor a Vercel deployment is a database backup.

## 1. Data Locations
- **Production Database**: Managed PostgreSQL (recommended: Supabase).
- **Primary Database Backup**: Managed provider automated backups (subject to selected Supabase plan).
- **Secondary Database Backup**: Encrypted `pg_dump` archive stored in an independent private object bucket or offline encrypted drive.
- **Document Storage**: Private bucket (`sky-building-private` in Supabase Storage or `.local-storage/` in local dev).
- **Document Backup**: Periodic encrypted sync of the private storage bucket to secondary storage.

## 2. Retention Targets (Configurable)
- Daily backups: 30 days
- Weekly backups: 12 weeks
- Monthly backups: 12 months
*(Targets are configurable and depend on the chosen managed database plan.)*

## 3. Recovery Objectives (Targets, Not Guarantees Without Testing)
- **RPO**: 24 hours (or lower with Point-in-Time Recovery)
- **RTO**: 2 hours

## 4. Local Backup & Safe Restore Test
Create a local SQL dump:
```bash
pg_dump "$DATABASE_URL" --format=custom --file=sky_building_backup.dump
```
Restore to a **separate test database** (never overwrite production automatically):
```bash
createdb sky_building_restore_test
pg_restore --dbname=sky_building_restore_test --no-owner sky_building_backup.dump
```
Verify row counts across `Tenant`, `Room`, `Bill`, `Payment`, `Receipt`, `SecurityDeposit`, `Expense`, and `AuditLog`.

## 5. Credential Rotation
If any database, Razorpay, or session secret is compromised:
1. Rotate the credential in the provider dashboard immediately.
2. Update Vercel / hosting environment variables and redeploy.
3. Audit `AuditLog` for unauthorized access attempts.
