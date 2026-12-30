import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { compareBillingPeriodsDesc } from "@/lib/sequence";
import { formatDateIST } from "@/lib/utils";
import { PayBillWidget } from "@/components/tenant/PayBillWidget";

export const dynamic = "force-dynamic";

export default async function TenantCurrentBillPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const rawBills = await prisma.bill.findMany({
    where: { tenantId: user.tenantId, status: { not: "DRAFT" } },
    include: {
      room: true,
      items: true,
      payments: {
        where: { status: "PENDING", proofUrl: { not: null } },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Always sort numerically by (year, month) so e.g. 2027-06 always appears above 2027-4.
  const bills = [...rawBills].sort((a, b) => {
    const cmp = compareBillingPeriodsDesc(a.billingPeriod, b.billingPeriod);
    return cmp !== 0 ? cmp : b.createdAt.getTime() - a.createdAt.getTime();
  });

  const current = bills[0];
  const earlierUnpaidBills = current
    ? bills
        .slice(1)
        .filter((b) => b.balancePaise > 0 && b.status !== "CANCELLED")
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Bills & Payments
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Always shows your latest bill with full remaining dues and unpaid earlier months.
        </p>
      </div>

      {current ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1E3355] pb-4">
              <div>
                <p className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">
                  {current.billCode} • Latest Bill
                </p>
                <h2 className="text-lg font-bold">
                  Billing Period: {current.billingPeriod} (Room {current.room.roomNumber})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Due {formatDateIST(current.dueDate)}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  current.status === "PAID"
                    ? "bg-emerald-500/10 text-emerald-500"
                    : current.status === "OVERDUE"
                    ? "bg-red-500/10 text-red-500"
                    : "bg-amber-500/10 text-amber-500"
                }`}
              >
                {current.status}
              </span>
            </div>

            {/* Highlight unpaid earlier months if carried forward */}
            {(current.previousOutstandingPaise > 0 || earlierUnpaidBills.length > 0) && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Previous Pending Due Included: {formatINR(current.previousOutstandingPaise)}
                  </p>
                  {earlierUnpaidBills.length > 0 && (
                    <p>
                      Unpaid earlier month(s):{" "}
                      <span className="font-semibold">
                        {earlierUnpaidBills
                          .map((b) => `${b.billingPeriod} (${formatINR(b.currentBillPaise)})`)
                          .join(", ")}
                      </span>
                    </p>
                  )}
                  <p>
                    Total amount you need to pay (including all remaining dues):{" "}
                    <span className="font-bold">{formatINR(current.balancePaise)}</span>
                  </p>
                </div>
              </div>
            )}

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Fixed Room Rent ({current.billingPeriod})</dt>
                <dd>{formatINR(current.fixedRentPaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Electricity Charges</dt>
                <dd>{formatINR(current.electricityChargesPaise)}</dd>
              </div>
              {current.previousOutstandingPaise > 0 && (
                <div className="flex justify-between text-amber-600 dark:text-amber-400">
                  <dt>Previous Pending Due (Unpaid Months)</dt>
                  <dd className="font-medium">{formatINR(current.previousOutstandingPaise)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 dark:border-[#1E3355] pt-2 font-semibold">
                <dt>Total Payable</dt>
                <dd>{formatINR(current.totalPayablePaise)}</dd>
              </div>
              <div className="flex justify-between text-emerald-500">
                <dt>Paid So Far</dt>
                <dd>{formatINR(current.paidAmountPaise)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-[#1E3355] pt-2 text-base font-bold text-sky-600 dark:text-[#00BFFF]">
                <dt>Amount to Pay (Remaining Balance)</dt>
                <dd>{formatINR(current.balancePaise)}</dd>
              </div>
            </dl>

            {current.notes && (
              <p className="text-xs font-medium text-sky-600 dark:text-[#00BFFF]">
                Note: {current.notes}
              </p>
            )}
          </div>

          {current.balancePaise > 0 && (
            <PayBillWidget
              tenantId={user.tenantId}
              billId={current.id}
              billCode={current.billCode}
              balancePaise={current.balancePaise}
              hasQr={Boolean(current.paymentQrKey)}
              hasPendingProof={current.payments.length > 0}
            />
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center text-sm text-slate-500">
          No bills published yet.
        </div>
      )}

      {bills.length > 1 && (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <h3 className="text-sm font-semibold mb-3">Previous Bills</h3>
          <div className="space-y-2 text-xs">
            {bills.slice(1).map((b) => (
              <div
                key={b.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
              >
                <div>
                  <p className="font-semibold">
                    {b.billCode} ({b.billingPeriod})
                  </p>
                  <p className="text-slate-500">Due {formatDateIST(b.dueDate)}</p>
                  {b.notes && (
                    <p className="mt-1 text-[11px] font-medium text-sky-600 dark:text-[#00BFFF]">
                      {b.notes}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold">{formatINR(b.totalPayablePaise)}</p>
                  <span
                    className={`font-semibold ${
                      b.status === "PAID"
                        ? "text-emerald-500"
                        : b.status === "UNPAID" || b.status === "OVERDUE"
                        ? "text-amber-500"
                        : "text-slate-500"
                    }`}
                  >
                    {b.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
