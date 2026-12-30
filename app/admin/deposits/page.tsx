import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import { settleDepositAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminDepositsPage() {
  const deposits = await prisma.securityDeposit.findMany({
    include: { tenant: true, room: true, transactions: true },
    orderBy: { createdAt: "desc" },
  });

  const heldDeposits = deposits.filter((d) => d.heldAmountPaise > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Security Deposits
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tracked separately from rental income. Process itemized move-out settlements.
        </p>
      </div>

      {heldDeposits.length > 0 && (
        <form
          action={settleDepositAction}
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold">Process Final Deposit Settlement</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              name="depositId"
              required
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              {heldDeposits.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.tenant.fullName} (Room {d.room.roomNumber}) — Held {formatINR(d.heldAmountPaise)}
                </option>
              ))}
            </select>
            <input
              name="pendingRent"
              type="number"
              defaultValue="0"
              min="0"
              placeholder="Pending Rent (₹)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="finalElectricity"
              type="number"
              defaultValue="0"
              min="0"
              placeholder="Final Electricity (₹)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="damageDeductions"
              type="number"
              defaultValue="0"
              min="0"
              placeholder="Damage Deductions (₹)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="damageNotes"
              placeholder="Deduction Notes"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <SubmitButton
            pendingText="Settling..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            Calculate & Settle Deposit
          </SubmitButton>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Deposit ID</th>
              <th className="px-4 py-3">Tenant / Room</th>
              <th className="px-4 py-3">Original</th>
              <th className="px-4 py-3">Held</th>
              <th className="px-4 py-3">Refunded</th>
              <th className="px-4 py-3">Received Date</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {deposits.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-mono text-xs">{d.depositCode}</td>
                <td className="px-4 py-3 text-xs">
                  {d.tenant.fullName} (Room {d.room.roomNumber})
                </td>
                <td className="px-4 py-3">{formatINR(d.amountPaise)}</td>
                <td className="px-4 py-3 font-semibold text-sky-600 dark:text-[#00BFFF]">
                  {formatINR(d.heldAmountPaise)}
                </td>
                <td className="px-4 py-3">{formatINR(d.refundedAmountPaise)}</td>
                <td className="px-4 py-3 text-xs">{formatDateIST(d.receivedDate)}</td>
                <td className="px-4 py-3 text-xs font-medium">{d.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
