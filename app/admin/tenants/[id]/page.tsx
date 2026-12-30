import Link from "next/link";
import { notFound } from "next/navigation";
import { KeyRound, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import {
  cancelUserPasswordResetAction,
  enableUserPasswordResetAction,
} from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminTenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, passwordResetAllowed: true } },
      tenancies: { include: { room: true } },
      bills: { orderBy: { createdAt: "desc" } },
      payments: { include: { receipt: true }, orderBy: { paymentDate: "desc" } },
      deposits: true,
    },
  });

  if (!tenant) notFound();

  const totalOutstanding = tenant.bills
    .filter((b) => b.status !== "CANCELLED")
    .reduce((s, b) => s + b.balancePaise, 0);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/tenants" className="text-xs text-sky-600 dark:text-[#00BFFF] hover:underline">
          ← Back to Tenants
        </Link>
        <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
              {tenant.fullName}
            </h1>
            <p className="text-xs text-slate-500 font-mono">
              {tenant.tenantCode} • {tenant.mobile} • {tenant.email}
            </p>
            {tenant.user && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500 font-mono">
                  Login ID: {tenant.user.email}
                </span>
                {tenant.user.passwordResetAllowed ? (
                  <div className="inline-flex items-center gap-1.5">
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                      Password Reset Enabled
                    </span>
                    <form action={cancelUserPasswordResetAction.bind(null, tenant.user.id)}>
                      <SubmitButton
                        pendingText="Cancelling..."
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-[#1E3355] px-2 py-0.5 text-[11px] text-slate-500 hover:text-red-500"
                      >
                        <X className="h-3 w-3" />
                        Cancel
                      </SubmitButton>
                    </form>
                  </div>
                ) : (
                  <form action={enableUserPasswordResetAction.bind(null, tenant.user.id)}>
                    <SubmitButton
                      pendingText="Enabling..."
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                    >
                      <KeyRound className="h-3 w-3" />
                      Reset Password
                    </SubmitButton>
                  </form>
                )}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-4 py-3 text-right">
            <p className="text-xs text-slate-500">Current Outstanding</p>
            <p className="text-xl font-bold text-amber-500">{formatINR(totalOutstanding)}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <h2 className="text-sm font-semibold mb-3">Bills</h2>
          <div className="space-y-2.5 text-xs">
            {tenant.bills.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
              >
                <div>
                  <p className="font-semibold">{b.billCode} ({b.billingPeriod})</p>
                  <p className="text-slate-500">
                    Total {formatINR(b.totalPayablePaise)} • Paid {formatINR(b.paidAmountPaise)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatINR(b.balancePaise)}</p>
                  <span className="text-[10px] uppercase">{b.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <h2 className="text-sm font-semibold mb-3">Payments & Receipts</h2>
          <div className="space-y-2.5 text-xs">
            {tenant.payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
              >
                <div>
                  <p className="font-semibold">{p.paymentCode} ({p.method})</p>
                  <p className="text-slate-500">{formatDateIST(p.paymentDate)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-emerald-500">{formatINR(p.amountPaise)}</p>
                  {p.receipt && (
                    <a
                      href={`/api/receipts/${p.receipt.id}`}
                      className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                    >
                      Download {p.receipt.receiptCode}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
