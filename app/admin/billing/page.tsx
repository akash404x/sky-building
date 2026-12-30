import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { compareBillingPeriodsDesc, getCurrentBillingPeriodIST } from "@/lib/sequence";
import {
  generateBillsAction,
  publishPeriodAction,
  unpublishPeriodAction,
} from "@/app/admin/actions";
import { BillQrUploader } from "@/components/admin/BillQrUploader";
import { BulkBillQrUploader } from "@/components/admin/BulkBillQrUploader";
import { BillingPeriodCalendar } from "@/components/admin/BillingPeriodCalendar";
import { PublishPeriodCard } from "@/components/admin/PublishPeriodCard";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminBillingPage() {
  const [buildings, cycles, rawBills] = await Promise.all([
    prisma.building.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } }),
    prisma.billingCycle.findMany({
      include: { building: true },
      orderBy: { billingPeriod: "desc" },
    }),
    prisma.bill.findMany({
      include: { tenant: true, room: true },
      orderBy: [{ createdAt: "desc" }],
      take: 100,
    }),
  ]);

  const bills = [...rawBills].sort((a, b) => {
    const cmp = compareBillingPeriodsDesc(a.billingPeriod, b.billingPeriod);
    return cmp !== 0 ? cmp : a.room.roomNumber.localeCompare(b.room.roomNumber);
  });

  const defaultPeriod = getCurrentBillingPeriodIST();
  const availablePeriods = Array.from(new Set(bills.map((b) => b.billingPeriod)));

  // Group billing cycles by billingPeriod so all buildings publish together in one click
  const groupedCyclesMap = new Map<
    string,
    { billingPeriod: string; buildingNames: string[]; hasDraft: boolean }
  >();
  for (const c of cycles) {
    const existing = groupedCyclesMap.get(c.billingPeriod) ?? {
      billingPeriod: c.billingPeriod,
      buildingNames: [],
      hasDraft: false,
    };
    existing.buildingNames.push(c.building.name);
    if (c.status === "DRAFT") existing.hasDraft = true;
    groupedCyclesMap.set(c.billingPeriod, existing);
  }
  const groupedCycles = Array.from(groupedCyclesMap.values()).sort((a, b) =>
    compareBillingPeriodsDesc(a.billingPeriod, b.billingPeriod)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Automatic Monthly Billing
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Generate draft monthly bills combining fixed rent, approved electricity readings, and previous dues.
        </p>
      </div>

      {buildings.length > 0 && (
        <BillingPeriodCalendar
          buildings={buildings.map((b) => ({ id: b.id, name: b.name }))}
          cycles={cycles.map((c) => ({
            buildingId: c.buildingId,
            billingPeriod: c.billingPeriod,
            status: c.status,
          }))}
          defaultPeriod={defaultPeriod}
          action={generateBillsAction}
          onUnpublish={unpublishPeriodAction}
        />
      )}

      {bills.length > 0 && <BulkBillQrUploader periods={availablePeriods} />}

      {/* Billing Cycles Grouped by Month (All Buildings Together) */}
      {groupedCycles.length > 0 && (
        <div className="grid gap-3 md:grid-cols-2">
          {groupedCycles.map((gc) => {
            const periodDraftBills = bills.filter(
              (b) => b.billingPeriod === gc.billingPeriod && b.status === "DRAFT"
            );
            const missingQrCount = periodDraftBills.filter(
              (b) => b.balancePaise > 0 && !b.paymentQrKey
            ).length;

            return (
              <PublishPeriodCard
                key={gc.billingPeriod}
                billingPeriod={gc.billingPeriod}
                buildingNames={gc.buildingNames}
                hasDraft={gc.hasDraft}
                draftBillCount={periodDraftBills.length}
                missingQrCount={missingQrCount}
                onPublish={publishPeriodAction}
                onUnpublish={unpublishPeriodAction}
              />
            );
          })}
        </div>
      )}

      {/* Bills Table */}
      <BulkDeleteSection
        entityType="bills"
        allIds={bills.map((b) => b.id)}
        label="bills"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Bill ID</th>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Tenant / Room</th>
                <th className="px-4 py-3">Rent</th>
                <th className="px-4 py-3">Electricity</th>
                <th className="px-4 py-3">Prev Due</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Payment QR</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3">
                    <BulkItemCheckbox id={b.id} />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{b.billCode}</td>
                  <td className="px-4 py-3 text-xs">{b.billingPeriod}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold">{b.tenant.fullName}</span>
                    <span className="block text-slate-500">Room {b.room.roomNumber}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{formatINR(b.fixedRentPaise)}</td>
                  <td className="px-4 py-3 text-xs">{formatINR(b.electricityChargesPaise)}</td>
                  <td className="px-4 py-3 text-xs">{formatINR(b.previousOutstandingPaise)}</td>
                  <td className="px-4 py-3 font-semibold">{formatINR(b.totalPayablePaise)}</td>
                  <td className="px-4 py-3 font-bold text-amber-500">{formatINR(b.balancePaise)}</td>
                  <td className="px-4 py-3">
                    <BillQrUploader billId={b.id} hasQr={Boolean(b.paymentQrKey)} />
                  </td>
                  <td className="px-4 py-3 text-xs font-medium">
                    <span
                      className={
                        b.status === "PAID"
                          ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                          : b.status === "UNPAID" || b.status === "OVERDUE"
                          ? "text-amber-600 dark:text-amber-400 font-semibold"
                          : ""
                      }
                    >
                      {b.status}
                    </span>
                    {b.notes && (
                      <span className="mt-0.5 block text-[11px] font-normal text-sky-600 dark:text-[#00BFFF]">
                        {b.notes}
                      </span>
                    )}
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
