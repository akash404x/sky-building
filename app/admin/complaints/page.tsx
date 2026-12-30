import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/utils";
import { updateComplaintStatusAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminComplaintsPage() {
  const complaints = await prisma.complaint.findMany({
    include: { tenant: true, room: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Complaints & Maintenance
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Track, respond to, resolve, or bulk-delete maintenance tickets.
        </p>
      </div>

      <BulkDeleteSection
        entityType="complaints"
        allIds={complaints.map((c) => c.id)}
        label="complaints"
      >
        <div className="space-y-4">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="pt-1">
                    <BulkItemCheckbox id={c.id} />
                  </div>
                  <div>
                    <span className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">
                      {c.ticketCode}
                    </span>
                    <h2 className="font-semibold text-slate-900 dark:text-slate-50">{c.title}</h2>
                    <p className="text-xs text-slate-500">
                      {c.tenant.fullName} • Room {c.room.roomNumber} • {c.category} •{" "}
                      {formatDateTimeIST(c.createdAt)}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-500">
                  {c.status}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{c.description}</p>

              <form action={updateComplaintStatusAction} className="flex flex-wrap gap-2 pt-2">
                <input type="hidden" name="complaintId" value={c.id} />
                <select
                  name="status"
                  defaultValue={c.status}
                  className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-1.5 text-xs"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="ACKNOWLEDGED">ACKNOWLEDGED</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
                <input
                  name="adminResponse"
                  defaultValue={c.adminResponse}
                  placeholder="Admin response / resolution note"
                  className="flex-1 min-w-[200px] rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-1.5 text-xs"
                />
                <SubmitButton
                  pendingText="Updating..."
                  className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                >
                  Update
                </SubmitButton>
              </form>
            </div>
          ))}
        </div>
      </BulkDeleteSection>
    </div>
  );
}
