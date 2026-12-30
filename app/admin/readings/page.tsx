import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { getCurrentBillingPeriodIST } from "@/lib/sequence";
import { approveReadingAction, recordMeterReadingAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminReadingsPage() {
  const [meters, readings] = await Promise.all([
    prisma.meter.findMany({
      where: { status: "ACTIVE" },
      include: { room: true },
      orderBy: { meterNumber: "asc" },
    }),
    prisma.meterReading.findMany({
      include: { meter: { include: { room: true } }, enteredBy: true },
      orderBy: { readingDate: "desc" },
      take: 40,
    }),
  ]);

  const defaultPeriod = getCurrentBillingPeriodIST();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Electricity Meter Readings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Enter monthly readings. Consumed units and charges are calculated automatically.
        </p>
      </div>

      <form
        action={recordMeterReadingAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold">Record Monthly Reading</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            name="meterId"
            required
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          >
            {meters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.meterNumber} (Room {m.room?.roomNumber ?? "Shared"} • Prev: {m.currentReading})
              </option>
            ))}
          </select>
          <input
            name="billingPeriod"
            defaultValue={defaultPeriod}
            placeholder="YYYY-MM"
            required
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <input
            name="currentReading"
            type="number"
            min={0}
            required
            placeholder="Current Reading (kWh)"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <SubmitButton
            pendingText="Saving..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950"
          >
            Save Reading
          </SubmitButton>
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Room / Meter</th>
              <th className="px-4 py-3">Prev → Curr</th>
              <th className="px-4 py-3">Units</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {readings.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono text-xs">{r.billingPeriod}</td>
                <td className="px-4 py-3 text-xs">
                  Room {r.meter.room?.roomNumber ?? "Shared"} ({r.meter.meterNumber})
                </td>
                <td className="px-4 py-3 text-xs">
                  {r.previousReading} → {r.currentReading}
                </td>
                <td className="px-4 py-3 font-semibold">{r.consumedUnits} kWh</td>
                <td className="px-4 py-3 font-semibold">{formatINR(r.amountPaise)}</td>
                <td className="px-4 py-3 text-xs">
                  {r.approvalStatus === "PENDING" ? (
                    <form action={approveReadingAction.bind(null, r.id)}>
                      <SubmitButton
                        pendingText="Approving..."
                        className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-500 hover:bg-emerald-500/25"
                      >
                        Approve
                      </SubmitButton>
                    </form>
                  ) : (
                    <span className="text-emerald-500 font-medium">{r.approvalStatus}</span>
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
