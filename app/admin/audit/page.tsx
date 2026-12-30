import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateTimeIST } from "@/lib/utils";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminAuditLedgerPage() {
  const entries = await prisma.financialLedger.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Financial Audit Ledger
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Financial transaction history with password-protected bulk cleanup.
        </p>
      </div>

      <BulkDeleteSection
        entityType="audit"
        allIds={entries.map((e) => e.id)}
        label="ledger entries"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Entry</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Direction</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                    No financial ledger entries recorded.
                  </td>
                </tr>
              ) : (
                entries.map((e) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3">
                      <BulkItemCheckbox id={e.id} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{e.entryCode}</td>
                    <td className="px-4 py-3 text-xs font-medium">{e.entryType}</td>
                    <td className="px-4 py-3 text-xs">{e.direction}</td>
                    <td className="px-4 py-3 font-semibold">{formatINR(e.amountPaise)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{e.referenceId ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{e.reason}</td>
                    <td className="px-4 py-3 text-xs">{formatDateTimeIST(e.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </BulkDeleteSection>
    </div>
  );
}
