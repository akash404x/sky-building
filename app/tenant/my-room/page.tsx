import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantMyRoomPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const tenancy = await prisma.tenancy.findFirst({
    where: { tenantId: user.tenantId, status: "ACTIVE" },
    include: {
      room: { include: { floor: true, meters: { where: { status: "ACTIVE" } } } },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">My Room</h1>
      {tenancy ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold">Room {tenancy.room.roomNumber}</h2>
              <p className="text-xs text-slate-500">
                {tenancy.room.roomType} • {tenancy.room.floor.name}
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500">
              ACTIVE TENANCY
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-3">
              <p className="text-xs text-slate-500">Monthly Rent</p>
              <p className="font-bold">{formatINR(tenancy.monthlyRentPaise)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-3">
              <p className="text-xs text-slate-500">Electricity Rate</p>
              <p className="font-bold">{formatINR(tenancy.electricityRatePaise)}/unit</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-3">
              <p className="text-xs text-slate-500">Agreement End</p>
              <p className="font-bold">{formatDateIST(tenancy.agreementEndDate)}</p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500">No active room assignment.</p>
      )}
    </div>
  );
}
