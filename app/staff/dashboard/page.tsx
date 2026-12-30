import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function StaffDashboardPage() {
  const [activeMeters, openComplaints] = await Promise.all([
    prisma.meter.count({ where: { status: "ACTIVE" } }),
    prisma.complaint.count({
      where: { status: { in: ["OPEN", "ACKNOWLEDGED", "ASSIGNED", "IN_PROGRESS"] } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Staff Operations Dashboard
        </h1>
        <p className="text-sm text-slate-500">
          Enter monthly electricity meter readings and manage maintenance tasks.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/staff/readings"
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 hover:border-sky-500"
        >
          <p className="text-xs text-slate-500">Active Sub-Meters</p>
          <p className="mt-2 text-3xl font-bold text-sky-600 dark:text-[#00BFFF]">
            {activeMeters}
          </p>
          <p className="mt-2 text-xs font-medium">Enter Monthly Readings →</p>
        </Link>

        <Link
          href="/staff/tasks"
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 hover:border-sky-500"
        >
          <p className="text-xs text-slate-500">Open Maintenance Tasks</p>
          <p className="mt-2 text-3xl font-bold text-amber-500">{openComplaints}</p>
          <p className="mt-2 text-xs font-medium">View Tasks →</p>
        </Link>
      </div>
    </div>
  );
}
