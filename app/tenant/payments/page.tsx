import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantPaymentsPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const payments = await prisma.payment.findMany({
    where: { tenantId: user.tenantId },
    include: { receipt: true, bill: true },
    orderBy: { paymentDate: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Payment History
      </h1>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Payment ID</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-xs">{p.paymentCode}</td>
                <td className="px-4 py-3 text-xs">{formatDateIST(p.paymentDate)}</td>
                <td className="px-4 py-3 text-xs">{p.method}</td>
                <td className="px-4 py-3 font-semibold">{formatINR(p.amountPaise)}</td>
                <td className="px-4 py-3 text-xs font-medium">{p.status}</td>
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
    </div>
  );
}
