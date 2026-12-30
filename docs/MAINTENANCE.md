# Maintenance & Operations

- **Demo Reset (Local Only)**: `npm run db:reset:demo`
- **Health Check**: `GET /api/health` and `/admin/system-health`
- **Overdue Detection**: Trigger `POST /api/cron/reminders` daily to mark overdue bills and send reminders.
