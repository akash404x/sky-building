import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminSystemHealthPage() {
  const env = getEnv();
  let dbConnected = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  const recentJobs = await prisma.jobExecution.findMany({
    orderBy: { startedAt: "desc" },
    take: 8,
  });

  const checks = [
    { name: "Database Connection", status: dbConnected ? "Healthy" : "Error" },
    { name: "Environment Mode", status: env.NODE_ENV === "development" ? "Demo / Development" : env.NODE_ENV },
    { name: "Authentication", status: env.AUTH_PROVIDER === "supabase" ? "Configured (Supabase)" : "Demo Mode (Local)" },
    { name: "Document Storage", status: env.STORAGE_PROVIDER === "supabase" ? "Configured (Supabase)" : "Local Private Vault" },
    { name: "Payment Gateway", status: env.PAYMENT_PROVIDER === "razorpay" ? (env.RAZORPAY_KEY_ID ? "Configured (Razorpay)" : "Not Configured") : "Demo Mode (Simulator)" },
    { name: "Email Delivery", status: env.EMAIL_PROVIDER === "resend" ? (env.RESEND_API_KEY ? "Configured (Resend)" : "Not Configured") : "Demo Mode (Local Preview)" },
    { name: "Backup Strategy", status: env.BACKUP_SECONDARY_LOCATION_LABEL === "Not Configured" ? "Warning (Secondary Not Configured)" : "Configured" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          System Health
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Live infrastructure, integration, and scheduled job status (secrets are never displayed).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {checks.map((c) => (
          <div
            key={c.name}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
          >
            <p className="text-xs text-slate-500">{c.name}</p>
            <p className="mt-2 font-semibold text-sky-600 dark:text-[#00BFFF]">{c.status}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
        <h2 className="text-sm font-semibold mb-3">Recent Scheduled Jobs</h2>
        {recentJobs.length === 0 ? (
          <p className="text-xs text-slate-500">No scheduled jobs have executed yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {recentJobs.map((j) => (
              <div
                key={j.id}
                className="flex justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
              >
                <span className="font-mono font-semibold">{j.jobName}</span>
                <span>{j.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
