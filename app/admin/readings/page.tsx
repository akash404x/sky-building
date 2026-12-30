import { Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { getCurrentBillingPeriodIST } from "@/lib/sequence";
import {
  approveReadingAction,
  deleteMeterReadingAction,
  recordMeterReadingSafeAction,
} from "@/app/admin/actions";
import { ReadingsPeriodForm } from "@/components/admin/ReadingsPeriodForm";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminReadingsPage() {
  const [meters, readings, allReadingsKeys] = await Promise.all([
    prisma.meter.findMany({
      where: { status: "ACTIVE" },
      include: {
        room: {
          include: {
            tenancies: {
              where: { status: { in: ["ACTIVE", "NOTICE_PERIOD"] } },
              include: { tenant: { select: { fullName: true } } },
              take: 1,
            },
          },
        },
      },
      orderBy: { meterNumber: "asc" },
    }),
    prisma.meterReading.findMany({
      include: {
        meter: {
          include: {
            room: {
              include: {
                tenancies: {
                  where: { status: { in: ["ACTIVE", "NOTICE_PERIOD"] } },
                  include: { tenant: { select: { fullName: true } } },
                  take: 1,
                },
              },
            },
          },
        },
        enteredBy: true,
      },
      orderBy: { readingDate: "desc" },
      take: 40,
    }),
    prisma.meterReading.findMany({
      select: { meterId: true, billingPeriod: true, approvalStatus: true },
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

      {meters.length > 0 && (
        <ReadingsPeriodForm
          meters={meters.map((m) => ({
            id: m.id,
            meterNumber: m.meterNumber,
            roomNumber: m.room?.roomNumber ?? "Shared",
            tenantName: m.room?.tenancies?.[0]?.tenant?.fullName ?? null,
            currentReading: m.currentReading,
            ratePaise: m.room?.electricityRatePaise ?? m.ratePaise,
          }))}
          existingReadings={allReadingsKeys}
          defaultPeriod={defaultPeriod}
          action={recordMeterReadingSafeAction}
        />
      )}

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
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {readings.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono text-xs">{r.billingPeriod}</td>
                <td className="px-4 py-3 text-xs">
                  <span className="font-medium">
                    Room {r.meter.room?.roomNumber ?? "Shared"} ({r.meter.meterNumber})
                  </span>
                  {r.meter.room?.tenancies?.[0]?.tenant?.fullName && (
                    <span className="block text-slate-500">
                      {r.meter.room.tenancies[0].tenant.fullName}
                    </span>
                  )}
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
                <td className="px-4 py-3 text-right">
                  <form action={deleteMeterReadingAction.bind(null, r.id)}>
                    <SubmitButton
                      pendingText="Deleting..."
                      title="Delete reading"
                      className="rounded-md border border-red-500/40 bg-red-500/5 px-2.5 py-1 text-xs font-medium text-red-500 hover:bg-red-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
