import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";

export const dynamic = "force-dynamic";

export default async function TenantElectricityPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const tenancy = await prisma.tenancy.findFirst({
    where: { tenantId: user.tenantId, status: "ACTIVE" },
    include: {
      room: {
        include: {
          meters: {
            include: {
              readings: { orderBy: { billingPeriod: "desc" } },
            },
          },
        },
      },
    },
  });

  const readings = tenancy?.room.meters.flatMap((m) => m.readings) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Electricity Usage History
        </h1>
        <p className="text-sm text-slate-500">
          Verified monthly meter readings for your room.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Period</th>
              <th className="px-4 py-3">Previous</th>
              <th className="px-4 py-3">Current</th>
              <th className="px-4 py-3">Consumed</th>
              <th className="px-4 py-3">Rate</th>
              <th className="px-4 py-3">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
            {readings.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono text-xs">{r.billingPeriod}</td>
                <td className="px-4 py-3">{r.previousReading}</td>
                <td className="px-4 py-3">{r.currentReading}</td>
                <td className="px-4 py-3 font-semibold">{r.consumedUnits} units</td>
                <td className="px-4 py-3 text-xs">{formatINR(r.rateSnapshotPaise)}/unit</td>
                <td className="px-4 py-3 font-semibold">{formatINR(r.amountPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
