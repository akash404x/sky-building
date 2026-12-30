import { AlertTriangle, DatabaseBackup } from "lucide-react";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminBackupsPage() {
  const env = getEnv();
  const records = await prisma.backupRecord.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const latestVerified = records.find((r) => r.status === "RECORDED");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Backup & Disaster Recovery
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Database and document backup configuration, retention targets, and restore procedures.
        </p>
      </div>

      {!latestVerified && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-sm text-amber-500">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Automated External Backup Not Verified From App</p>
            <p className="text-xs mt-1 text-amber-400/90">
              In production, configure managed Supabase PostgreSQL backups and encrypted secondary off-site backups. See{" "}
              <code>docs/BACKUP_AND_RECOVERY.md</code> for step-by-step restore instructions.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <DatabaseBackup className="h-4 w-4 text-sky-600 dark:text-[#00BFFF]" />
            Primary Backup Provider
          </div>
          <p className="mt-2 font-semibold">{env.BACKUP_PRIMARY_PROVIDER}</p>
          <p className="mt-1 text-xs text-slate-500">
            Status: {env.NODE_ENV === "production" ? "Inspect in Provider Dashboard" : "Local Dev Mode"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <p className="text-xs text-slate-500">Secondary Off-Site Location</p>
          <p className="mt-2 font-semibold">{env.BACKUP_SECONDARY_LOCATION_LABEL}</p>
          <p className="mt-1 text-xs text-slate-500">
            Last verified: {latestVerified ? formatDateTimeIST(latestVerified.createdAt) : "None recorded"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <p className="text-xs text-slate-500">Configured Retention Targets</p>
          <p className="mt-2 text-sm font-semibold">
            Daily: {env.BACKUP_RETENTION_DAILY_DAYS}d • Weekly: {env.BACKUP_RETENTION_WEEKLY_WEEKS}w • Monthly: {env.BACKUP_RETENTION_MONTHLY_MONTHS}m
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Subject to actual managed database plan.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-3 text-sm">
        <h2 className="font-semibold text-slate-900 dark:text-slate-50">
          Restore & Disaster Recovery Checklist
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <li>A Git repository or Vercel deployment is NOT a database backup.</li>
          <li>Always restore to a separate staging/test database first before touching production.</li>
          <li>Verify Tenants, Rooms, Bills, Payments, Receipts, Deposits, Expenses, and Audit Logs after any restore.</li>
          <li>Store secondary database dumps encrypted (AES-256 / GPG) outside the primary cloud account.</li>
        </ul>
      </div>
    </div>
  );
}
