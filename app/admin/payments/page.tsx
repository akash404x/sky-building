import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { compareBillingPeriodsDesc } from "@/lib/sequence";
import { formatDateIST, formatDateTimeIST } from "@/lib/utils";
import {
  recordManualPaymentAction,
  rejectSubmittedPaymentAction,
  verifySubmittedPaymentAction,
} from "@/app/admin/actions";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const [unpaidBills, pendingVerifications, payments] = await Promise.all([
    prisma.bill.findMany({
      where: { status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] }, balancePaise: { gt: 0 } },
      include: { tenant: true, room: true },
      orderBy: [{ billingPeriod: "desc" }, { createdAt: "desc" }],
    }),
    prisma.payment.findMany({
      where: { status: "PENDING", proofUrl: { not: null } },
      include: { tenant: true, bill: { include: { room: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      include: { tenant: true, bill: true, receipt: true },
      orderBy: { paymentDate: "desc" },
      take: 40,
    }),
  ]);

  // Deduplicate by tenantId so each tenant appears once with their latest bill (sorted chronologically).
  const sortedUnpaidBills = [...unpaidBills].sort((a, b) => {
    const cmp = compareBillingPeriodsDesc(a.billingPeriod, b.billingPeriod);
    return cmp !== 0 ? cmp : b.createdAt.getTime() - a.createdAt.getTime();
  });
  const latestUnpaidByTenant = new Map<string, (typeof unpaidBills)[number]>();
  for (const bill of sortedUnpaidBills) {
    if (!latestUnpaidByTenant.has(bill.tenantId)) {
      latestUnpaidByTenant.set(bill.tenantId, bill);
    }
  }
  const tenantUnpaidOptions = Array.from(latestUnpaidByTenant.values()).sort((a, b) =>
    a.room.roomNumber.localeCompare(b.room.roomNumber)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Payments & Verification
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Verify tenant QR payment screenshots (auto-generates & emails receipt via Zoho Mail) or record manual payments.
        </p>
      </div>

      {/* Pending Verification Queue */}
      <div className="rounded-xl border border-amber-500/40 bg-white dark:bg-[#0B1736] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-amber-500">
            Pending Payment Verifications ({pendingVerifications.length})
          </h2>
        </div>

        {pendingVerifications.length === 0 ? (
          <p className="text-xs text-slate-500">No tenant payment screenshots awaiting verification.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pendingVerifications.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">
                      {p.paymentCode} • {p.bill?.billCode}
                    </p>
                    <p className="font-semibold text-sm">
                      {p.tenant.fullName} (Room {p.bill?.room?.roomNumber ?? "N/A"})
                    </p>
                    <p className="text-xs text-slate-500">
                      Submitted {formatDateTimeIST(p.createdAt)}
                      {p.referenceNumber ? ` • Ref/UTR: ${p.referenceNumber}` : ""}
                    </p>
                  </div>
                  <span className="text-lg font-bold text-emerald-500">
                    {formatINR(p.amountPaise)}
                  </span>
                </div>

                {p.proofUrl && (
                  <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-2">
                    <a
                      href={`/api/payments/${p.id}/proof`}
                      target="_blank"
                      rel="noreferrer"
                      className="block"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/payments/${p.id}/proof`}
                        alt={`Payment proof for ${p.paymentCode}`}
                        className="max-h-48 w-full object-contain rounded"
                      />
                      <span className="mt-1.5 block text-center text-[11px] text-sky-600 dark:text-[#00BFFF] hover:underline">
                        Open Full Screenshot ↗
                      </span>
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <form action={verifySubmittedPaymentAction.bind(null, p.id)}>
                    <SubmitButton
                      pendingText="Verifying..."
                      className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:opacity-90"
                    >
                      Verify & Email Receipt
                    </SubmitButton>
                  </form>

                  <form action={rejectSubmittedPaymentAction} className="flex flex-1 gap-2 min-w-[180px]">
                    <input type="hidden" name="paymentId" value={p.id} />
                    <input
                      name="reason"
                      placeholder="Rejection reason"
                      className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-2.5 py-1.5 text-xs"
                    />
                    <SubmitButton
                      pendingText="Rejecting..."
                      className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
                    >
                      Reject
                    </SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {tenantUnpaidOptions.length > 0 && (
        <form
          action={recordManualPaymentAction}
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold">Record Offline / Manual Payment Directly</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              name="billId"
              required
              className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              {tenantUnpaidOptions.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.tenant.fullName} (Room {b.room.roomNumber}) — Total Due {formatINR(b.balancePaise)}
                </option>
              ))}
            </select>
            <input
              name="amount"
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="Amount (₹)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <select
              name="method"
              defaultValue="CASH"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              <option value="CASH">Cash</option>
              <option value="UPI">Direct UPI</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
            </select>
            <input
              name="referenceNumber"
              placeholder="Reference / UTR (optional)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <SubmitButton
            pendingText="Recording Payment..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            Record Payment & Issue Receipt
          </SubmitButton>
        </form>
      )}

      <BulkDeleteSection
        entityType="payments"
        allIds={payments.map((p) => p.id)}
        label="payments"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Payment ID</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <BulkItemCheckbox id={p.id} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{p.paymentCode}</td>
                  <td className="px-4 py-3 text-xs font-medium">{p.tenant.fullName}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(p.amountPaise)}</td>
                  <td className="px-4 py-3 text-xs">
                    {p.method} {p.isDemo ? "(DEMO)" : ""}
                  </td>
                  <td className="px-4 py-3 text-xs">{formatDateIST(p.paymentDate)}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-emerald-500">{p.status}</td>
                  <td className="px-4 py-3 text-xs">
                    {p.receipt ? (
                      <a
                        href={`/api/receipts/${p.receipt.id}`}
                        className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                      >
                        {p.receipt.receiptCode}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </BulkDeleteSection>
    </div>
  );
}
