import { prisma } from "@/lib/prisma";
import { getCurrentBillingPeriodIST } from "@/lib/sequence";
import { recordMeterReadingAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function StaffReadingsPage() {
  const [meters, recentReadings] = await Promise.all([
    prisma.meter.findMany({
      where: { status: "ACTIVE" },
      include: { room: true },
      orderBy: { meterNumber: "asc" },
    }),
    prisma.meterReading.findMany({
      include: { meter: { include: { room: true } } },
      orderBy: { readingDate: "desc" },
      take: 20,
    }),
  ]);

  const defaultPeriod = getCurrentBillingPeriodIST();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Enter Meter Readings
        </h1>
        <p className="text-sm text-slate-500">
          Staff-entered readings are queued for owner approval before billing.
        </p>
      </div>

      <form
        action={recordMeterReadingAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 grid gap-3 sm:grid-cols-4"
      >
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
          required
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <input
          name="currentReading"
          type="number"
          min={0}
          required
          placeholder="Current Reading"
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <SubmitButton
          pendingText="Submitting..."
          className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950"
        >
          Submit Reading
        </SubmitButton>
      </form>

      <div className="space-y-2.5">
        {recentReadings.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 flex justify-between text-xs"
          >
            <div>
              <p className="font-semibold">
                Room {r.meter.room?.roomNumber ?? "Shared"} ({r.billingPeriod})
              </p>
              <p className="text-slate-500">
                {r.previousReading} → {r.currentReading} ({r.consumedUnits} units)
              </p>
            </div>
            <span className="font-medium">{r.approvalStatus}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
