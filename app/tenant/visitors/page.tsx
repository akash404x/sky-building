import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatDateIST } from "@/lib/utils";
import { createVisitorAction } from "@/app/tenant/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function TenantVisitorsPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const visitors = await prisma.visitor.findMany({
    where: { tenantId: user.tenantId },
    orderBy: { visitDate: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Visitor Pre-Approval
      </h1>

      <form
        action={createVisitorAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 grid gap-3 sm:grid-cols-5"
      >
        <input
          name="visitorName"
          required
          placeholder="Visitor Name"
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <input
          name="visitDate"
          type="date"
          required
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <input
          name="expectedTime"
          required
          placeholder="Time (e.g. 5:00 PM)"
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <input
          name="purpose"
          required
          placeholder="Purpose"
          className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <SubmitButton
          pendingText="Registering..."
          className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
        >
          Register Visitor
        </SubmitButton>
      </form>

      <div className="space-y-2.5">
        {visitors.map((v) => (
          <div
            key={v.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 flex justify-between text-sm"
          >
            <div>
              <p className="font-semibold">{v.visitorName}</p>
              <p className="text-xs text-slate-500">
                {formatDateIST(v.visitDate)} • {v.expectedTime} • {v.purpose}
              </p>
            </div>
            <span className="text-xs font-medium text-sky-500">{v.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
