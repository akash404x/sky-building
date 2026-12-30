import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatDateTimeIST } from "@/lib/utils";
import { createComplaintAction } from "@/app/tenant/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function TenantComplaintsPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const complaints = await prisma.complaint.findMany({
    where: { tenantId: user.tenantId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Complaints & Maintenance
        </h1>
        <p className="text-sm text-slate-500">Raise a maintenance request and track its status.</p>
      </div>

      <form
        action={createComplaintAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold">Raise New Complaint</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            name="title"
            required
            placeholder="Issue summary (e.g. Fan noise)"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <select
            name="category"
            defaultValue="PLUMBING"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          >
            <option value="ELECTRICITY">Electricity</option>
            <option value="WATER">Water</option>
            <option value="PLUMBING">Plumbing</option>
            <option value="FAN">Fan</option>
            <option value="LIGHT">Light</option>
            <option value="INTERNET">Internet</option>
            <option value="CLEANING">Cleaning</option>
            <option value="DOOR_LOCK">Door / Lock</option>
            <option value="OTHER">Other</option>
          </select>
          <select
            name="priority"
            defaultValue="MEDIUM"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <textarea
          name="description"
          required
          rows={3}
          placeholder="Describe the issue..."
          className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <SubmitButton
          pendingText="Submitting..."
          className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
        >
          Submit Complaint
        </SubmitButton>
      </form>

      <div className="space-y-3">
        {complaints.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
          >
            <div className="flex justify-between items-center">
              <div>
                <span className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">{c.ticketCode}</span>
                <h3 className="font-semibold">{c.title}</h3>
              </div>
              <span className="rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-500">
                {c.status}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{c.description}</p>
            {c.adminResponse && (
              <p className="mt-2 text-xs text-emerald-500">Owner Note: {c.adminResponse}</p>
            )}
            <p className="mt-2 text-[11px] text-slate-500">{formatDateTimeIST(c.createdAt)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
