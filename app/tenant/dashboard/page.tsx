import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { compareBillingPeriodsDesc } from "@/lib/sequence";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantDashboardPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const tenant = await prisma.tenant.findUnique({
    where: { id: user.tenantId },
    include: {
      tenancies: {
        where: { status: "ACTIVE" },
        include: { room: { include: { floor: true } } },
        take: 1,
      },
      bills: {
        where: { status: { not: "DRAFT" } },
        orderBy: { createdAt: "desc" },
      },
      payments: {
        where: { status: "CAPTURED" },
        include: { receipt: true },
        orderBy: { paymentDate: "desc" },
        take: 3,
      },
      deposits: {
        where: { status: { in: ["HELD", "PARTIALLY_REFUNDED"] } },
      },
      complaints: {
        where: { status: { in: ["OPEN", "IN_PROGRESS", "ACKNOWLEDGED"] } },
      },
    },
  });

  if (!tenant) redirect("/login");

  const activeTenancy = tenant.tenancies[0];
  const sortedBills = [...tenant.bills].sort((a, b) => {
    const cmp = compareBillingPeriodsDesc(a.billingPeriod, b.billingPeriod);
    return cmp !== 0 ? cmp : b.createdAt.getTime() - a.createdAt.getTime();
  });
  const currentBill = sortedBills[0];
  const depositHeld = tenant.deposits.reduce((s, d) => s + d.heldAmountPaise, 0);
  const announcements = await prisma.announcement.findMany({
    orderBy: [{ isPinned: "desc" }, { publishDate: "desc" }],
    take: 2,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Welcome, {tenant.fullName}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {activeTenancy
            ? `Room ${activeTenancy.room.roomNumber} • ${activeTenancy.room.floor.name} • ${tenant.tenantCode}`
            : tenant.tenantCode}
        </p>
      </div>

      {/* Current Bill Highlight Card */}
      <div className="rounded-2xl border border-sky-500/30 bg-white dark:bg-[#0B1736] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-[#00BFFF]">
              Current Bill {currentBill ? `(${currentBill.billingPeriod})` : ""}
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-slate-50">
              {currentBill ? formatINR(currentBill.balancePaise) : "₹0"}
            </p>
            {currentBill && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Rent: {formatINR(currentBill.fixedRentPaise)} • Electricity:{" "}
                {formatINR(currentBill.electricityChargesPaise)} • Prev Due:{" "}
                {formatINR(currentBill.previousOutstandingPaise)} • Due:{" "}
                {formatDateIST(currentBill.dueDate)}
              </p>
            )}
          </div>
          {currentBill && currentBill.balancePaise > 0 ? (
            <Link
              href="/tenant/current-bill"
              className="inline-flex items-center justify-center rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-3 text-sm font-semibold text-white dark:text-slate-950"
            >
              Pay Now
            </Link>
          ) : (
            <span className="inline-flex rounded-full bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-500">
              All Settled
            </span>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <p className="text-xs text-slate-500">Security Deposit Held</p>
          <p className="mt-1 text-xl font-bold">{formatINR(depositHeld)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <p className="text-xs text-slate-500">Open Complaints</p>
          <p className="mt-1 text-xl font-bold">{tenant.complaints.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <p className="text-xs text-slate-500">Monthly Fixed Rent</p>
          <p className="mt-1 text-xl font-bold">
            {activeTenancy ? formatINR(activeTenancy.monthlyRentPaise) : "—"}
          </p>
        </div>
      </div>

      {/* Recent Receipts & Notices */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Recent Receipts</h2>
            <Link href="/tenant/receipts" className="text-xs text-sky-600 dark:text-[#00BFFF]">
              View all
            </Link>
          </div>
          {tenant.payments.length === 0 ? (
            <p className="text-xs text-slate-500">No payments yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {tenant.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
                >
                  <div>
                    <p className="font-semibold">{formatINR(p.amountPaise)}</p>
                    <p className="text-slate-500">{formatDateIST(p.paymentDate)}</p>
                  </div>
                  {p.receipt && (
                    <a
                      href={`/api/receipts/${p.receipt.id}`}
                      className="text-sky-600 dark:text-[#00BFFF] font-medium hover:underline"
                    >
                      {p.receipt.receiptCode} (PDF)
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Building Notices</h2>
            <Link href="/tenant/notices" className="text-xs text-sky-600 dark:text-[#00BFFF]">
              View all
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
              >
                <p className="font-semibold">{a.title}</p>
                <p className="mt-1 text-slate-500">{a.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
