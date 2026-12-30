import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantReceiptsPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const receipts = await prisma.receipt.findMany({
    where: { tenantId: user.tenantId },
    include: { payment: true },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        My Receipts
      </h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {receipts.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 flex items-center justify-between"
          >
            <div>
              <p className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">{r.receiptCode}</p>
              <p className="mt-1 text-lg font-bold">{formatINR(r.amountPaise)}</p>
              <p className="text-xs text-slate-500">
                {formatDateIST(r.issuedAt)} • {r.payment.method}
              </p>
            </div>
            <a
              href={`/api/receipts/${r.id}`}
              className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              PDF
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
