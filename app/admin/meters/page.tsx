import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { ResetMeterButton } from "@/components/admin/ResetMeterButton";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminMetersPage() {
  const meters = await prisma.meter.findMany({
    include: { room: { include: { building: true } } },
    orderBy: { meterNumber: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Electricity Meters
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Individual and shared sub-meters. Resetting or deleting meters requires admin password verification.
        </p>
      </div>

      <BulkDeleteSection
        entityType="meters"
        allIds={meters.map((m) => m.id)}
        label="meters"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Meter #</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Current Reading</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Reset</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {meters.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-xs text-slate-500">
                    No meters configured yet. Create a room to automatically add its meter.
                  </td>
                </tr>
              ) : (
                meters.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3">
                      <BulkItemCheckbox id={m.id} />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">{m.meterNumber}</td>
                    <td className="px-4 py-3 text-xs">
                      {m.room ? `${m.room.building.name} — Room ${m.room.roomNumber}` : "Unlinked"}
                    </td>
                    <td className="px-4 py-3 text-xs">{m.meterType}</td>
                    <td className="px-4 py-3 font-semibold">{m.currentReading} kWh</td>
                    <td className="px-4 py-3">{formatINR(m.ratePaise)}/unit</td>
                    <td className="px-4 py-3 text-xs">{m.status}</td>
                    <td className="px-4 py-3 text-right">
                      <ResetMeterButton
                        meterId={m.id}
                        meterNumber={m.meterNumber}
                        currentReading={m.currentReading}
                      />
                    </td>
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
