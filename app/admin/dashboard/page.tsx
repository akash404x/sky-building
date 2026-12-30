import Link from "next/link";
import {
  AlertCircle,
  Building2,
  DoorOpen,
  FileText,
  Gauge,
  IndianRupee,
  Plus,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import { DashboardCharts } from "@/components/admin/DashboardCharts";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalBuildings,
    rooms,
    activeTenants,
    bills,
    capturedPayments,
    deposits,
    expenses,
    pendingComplaints,
    recentPayments,
    overdueBills,
  ] = await Promise.all([
    prisma.building.count({ where: { status: "ACTIVE" } }),
    prisma.room.findMany({
      where: { isArchived: false },
      include: {
        tenancies: {
          where: { status: "ACTIVE" },
          include: { tenant: true },
        },
        bills: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { roomNumber: "asc" },
    }),
    prisma.tenant.count({ where: { status: "ACTIVE" } }),
    prisma.bill.findMany({ orderBy: { billingPeriod: "asc" } }),
    prisma.payment.findMany({
      where: { status: "CAPTURED" },
      select: { amountPaise: true },
    }),
    prisma.securityDeposit.findMany({
      where: { status: { in: ["HELD", "PARTIALLY_REFUNDED"] } },
      select: { heldAmountPaise: true },
    }),
    prisma.expense.findMany({ where: { isDeleted: false } }),
    prisma.complaint.count({
      where: { status: { in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "REOPENED"] } },
    }),
    prisma.payment.findMany({
      where: { status: "CAPTURED" },
      include: { tenant: true, receipt: true },
      orderBy: { paymentDate: "desc" },
      take: 5,
    }),
    prisma.bill.findMany({
      where: { status: { in: ["OVERDUE", "UNPAID", "PARTIALLY_PAID"] }, balancePaise: { gt: 0 } },
      include: { tenant: true, room: true },
      orderBy: { dueDate: "asc" },
      take: 6,
    }),
  ]);

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === "OCCUPIED").length;
  const vacantRooms = rooms.filter((r) => r.status === "VACANT").length;
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const monthlyExpectedPaise = rooms
    .filter((r) => r.status === "OCCUPIED")
    .reduce((sum, r) => sum + r.monthlyRentPaise, 0);

  const totalBilledPaise = bills.reduce((sum, b) => sum + b.currentBillPaise, 0);
  const totalCollectedPaise = capturedPayments.reduce((sum, p) => sum + p.amountPaise, 0);
  const totalOutstandingPaise = bills
    .filter((b) => b.status !== "CANCELLED" && b.status !== "DRAFT")
    .reduce((sum, b) => sum + b.balancePaise, 0);
  const overduePaise = bills
    .filter((b) => b.status === "OVERDUE")
    .reduce((sum, b) => sum + b.balancePaise, 0);

  const depositsHeldPaise = deposits.reduce((sum, d) => sum + d.heldAmountPaise, 0);
  const totalExpensesPaise = expenses.reduce((sum, e) => sum + e.amountPaise, 0);
  const netSurplusPaise = totalCollectedPaise - totalExpensesPaise;

  // Chart data
  const periodMap = new Map<string, { billed: number; collected: number }>();
  for (const b of bills) {
    const entry = periodMap.get(b.billingPeriod) ?? { billed: 0, collected: 0 };
    entry.billed += Math.round(b.currentBillPaise / 100);
    entry.collected += Math.round(b.paidAmountPaise / 100);
    periodMap.set(b.billingPeriod, entry);
  }
  const monthlyTrend = Array.from(periodMap.entries()).map(([period, v]) => ({
    period,
    billed: v.billed,
    collected: v.collected,
  }));

  const expCatMap = new Map<string, number>();
  for (const e of expenses) {
    expCatMap.set(e.category, (expCatMap.get(e.category) ?? 0) + Math.round(e.amountPaise / 100));
  }
  const expenseCategories = Array.from(expCatMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  const kpis = [
    { label: "Buildings", value: String(totalBuildings), sub: `${totalRooms} total rooms`, icon: Building2 },
    { label: "Occupancy", value: `${occupancyPct}%`, sub: `${occupiedRooms} occupied • ${vacantRooms} vacant`, icon: DoorOpen },
    { label: "Active Tenants", value: String(activeTenants), sub: `Expected rent ${formatINR(monthlyExpectedPaise)}`, icon: Users },
    { label: "Total Collected", value: formatINR(totalCollectedPaise), sub: `Billed ${formatINR(totalBilledPaise)}`, icon: IndianRupee },
    { label: "Outstanding", value: formatINR(totalOutstandingPaise), sub: `Overdue: ${formatINR(overduePaise)}`, icon: AlertCircle },
    { label: "Deposits Held", value: formatINR(depositsHeldPaise), sub: "Tracked separately", icon: ShieldCheck },
    { label: "Expenses", value: formatINR(totalExpensesPaise), sub: `Net surplus ${formatINR(netSurplusPaise)}`, icon: Wallet },
    { label: "Open Complaints", value: String(pendingComplaints), sub: "Maintenance queue", icon: Wrench },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Owner Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live financial, occupancy, and operational overview of Sky Building.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/readings"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-xs font-medium hover:border-sky-500"
          >
            <Gauge className="h-3.5 w-3.5 text-sky-600 dark:text-[#00BFFF]" />
            Enter Meter Reading
          </Link>
          <Link
            href="/admin/billing"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-xs font-medium hover:border-sky-500"
          >
            <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-[#00BFFF]" />
            Generate Bills
          </Link>
          <Link
            href="/admin/tenants/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Tenant
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <Icon className="h-4 w-4 text-sky-600 dark:text-[#00BFFF]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-50">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <DashboardCharts monthlyTrend={monthlyTrend} expenseCategories={expenseCategories} />

      {/* Digital Building Map Preview */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Digital Building Map
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Green: Settled • Yellow: Unpaid • Red: Overdue • Gray: Vacant
            </p>
          </div>
          <Link
            href="/admin/buildings"
            className="text-xs font-medium text-sky-600 dark:text-[#00BFFF] hover:underline"
          >
            Full Map →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {rooms.map((room) => {
            const latestBill = room.bills[0];
            let colorClass =
              "border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300";
            let statusText: string = room.status;

            if (room.status === "OCCUPIED") {
              if (latestBill?.status === "OVERDUE") {
                colorClass = "border-red-500/40 bg-red-500/10 text-red-500";
                statusText = "OVERDUE";
              } else if (latestBill && latestBill.balancePaise > 0) {
                colorClass = "border-amber-500/40 bg-amber-500/10 text-amber-500";
                statusText = "UNPAID";
              } else {
                colorClass = "border-emerald-500/40 bg-emerald-500/10 text-emerald-500";
                statusText = "SETTLED";
              }
            }

            return (
              <Link
                key={room.id}
                href={`/admin/rooms/${room.id}`}
                className={`rounded-lg border p-3 transition-colors hover:opacity-90 ${colorClass}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">{room.roomNumber}</span>
                  <span className="text-[10px] font-semibold uppercase">{statusText}</span>
                </div>
                <p className="mt-1 text-[11px] truncate opacity-85">
                  {room.tenancies[0]?.tenant.fullName ?? "Vacant"}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Tables: Outstanding Bills & Recent Payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Pending & Overdue Bills
            </h2>
            <Link href="/admin/billing" className="text-xs text-sky-600 dark:text-[#00BFFF]">
              View all
            </Link>
          </div>
          {overdueBills.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No pending bills.</p>
          ) : (
            <div className="space-y-2.5">
              {overdueBills.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {b.tenant.fullName} (Room {b.room.roomNumber})
                    </p>
                    <p className="text-slate-500">
                      {b.billCode} • Due {formatDateIST(b.dueDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-amber-500">{formatINR(b.balancePaise)}</p>
                    <span className="text-[10px] uppercase">{b.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Recent Payments
            </h2>
            <Link href="/admin/payments" className="text-xs text-sky-600 dark:text-[#00BFFF]">
              View all
            </Link>
          </div>
          {recentPayments.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {p.tenant.fullName}
                    </p>
                    <p className="text-slate-500">
                      {p.method} • {formatDateIST(p.paymentDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-500">{formatINR(p.amountPaise)}</p>
                    {p.receipt && (
                      <a
                        href={`/api/receipts/${p.receipt.id}`}
                        className="text-[10px] text-sky-600 dark:text-[#00BFFF] hover:underline"
                      >
                        {p.receipt.receiptCode}
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
