import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminReceiptsPage() {
  const receipts = await prisma.receipt.findMany({
    include: { tenant: true, payment: true, bill: { include: { room: true } } },
    orderBy: { issuedAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Official Payment Receipts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Download PDF receipts or open public QR verification links.
        </p>
      </div>

      <BulkDeleteSection
        entityType="receipts"
        allIds={receipts.map((r) => r.id)}
        label="receipts"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Receipt #</th>
                <th className="px-4 py-3">Tenant / Room</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Issued</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {receipts.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <BulkItemCheckbox id={r.id} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{r.receiptCode}</td>
                  <td className="px-4 py-3 text-xs">
                    {r.tenant.fullName} {r.bill?.room ? `(Room ${r.bill.room.roomNumber})` : ""}
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatINR(r.amountPaise)}</td>
                  <td className="px-4 py-3 text-xs">{formatDateIST(r.issuedAt)}</td>
                  <td className="px-4 py-3 text-xs flex items-center gap-3">
                    <a
                      href={`/api/receipts/${r.id}`}
                      className="text-sky-600 dark:text-[#00BFFF] font-medium hover:underline"
                    >
                      Download PDF
                    </a>
                    <a
                      href={`/receipts/verify/${r.verificationToken}`}
                      target="_blank"
                      className="text-slate-500 hover:underline"
                    >
                      Verify
                    </a>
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
