import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantDepositPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const deposits = await prisma.securityDeposit.findMany({
    where: { tenantId: user.tenantId },
    include: { room: true, transactions: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Security Deposit
      </h1>
      {deposits.map((d) => (
        <div
          key={d.id}
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-3"
        >
          <div className="flex justify-between">
            <div>
              <p className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">{d.depositCode}</p>
              <h2 className="font-semibold">Room {d.room.roomNumber}</h2>
            </div>
            <span className="text-xs font-semibold">{d.status}</span>
          </div>
          <p className="text-2xl font-bold">{formatINR(d.heldAmountPaise)} Held</p>
          <p className="text-xs text-slate-500">
            Original: {formatINR(d.amountPaise)} • Received: {formatDateIST(d.receivedDate)}
          </p>
        </div>
      ))}
    </div>
  );
}
