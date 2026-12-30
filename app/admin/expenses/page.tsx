import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import { createExpenseAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminExpensesPage() {
  const [buildings, expenses] = await Promise.all([
    prisma.building.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } }),
    prisma.expense.findMany({
      where: { isDeleted: false },
      include: { building: true },
      orderBy: { expenseDate: "desc" },
    }),
  ]);

  const totalPaise = expenses.reduce((s, e) => s + e.amountPaise, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            Building Expenses
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track maintenance, water, cleaning, repairs, and staff expenses.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-4 py-2 text-right">
          <p className="text-xs text-slate-500">Total Recorded</p>
          <p className="text-lg font-bold text-red-500">{formatINR(totalPaise)}</p>
        </div>
      </div>

      {buildings.length > 0 && (
        <form
          action={createExpenseAction}
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold">Add Expense</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <select
              name="buildingId"
              required
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              name="category"
              defaultValue="MAINTENANCE"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              <option value="MAINTENANCE">Maintenance</option>
              <option value="WATER">Water</option>
              <option value="ELECTRICITY">Electricity</option>
              <option value="CLEANING">Cleaning</option>
              <option value="PLUMBING">Plumbing</option>
              <option value="ELECTRICAL_REPAIRS">Electrical Repairs</option>
              <option value="INTERNET">Internet</option>
              <option value="SECURITY">Security</option>
              <option value="STAFF">Staff</option>
              <option value="OTHER">Other</option>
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
            <input
              name="description"
              required
              placeholder="Description"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="vendor"
              placeholder="Vendor (optional)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <select
              name="paymentMethod"
              defaultValue="UPI"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
            </select>
          </div>
          <SubmitButton
            pendingText="Recording..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            Record Expense
          </SubmitButton>
        </form>
      )}

      <BulkDeleteSection
        entityType="expenses"
        allIds={expenses.map((e) => e.id)}
        label="expenses"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3">
                    <BulkItemCheckbox id={e.id} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{e.expenseCode}</td>
                  <td className="px-4 py-3 text-xs font-medium">{e.category}</td>
                  <td className="px-4 py-3 text-xs">{e.description}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{e.vendor || "—"}</td>
                  <td className="px-4 py-3 text-xs">{formatDateIST(e.expenseDate)}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(e.amountPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </BulkDeleteSection>
    </div>
  );
}
