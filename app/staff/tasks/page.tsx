import { prisma } from "@/lib/prisma";
import { updateComplaintStatusAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function StaffTasksPage() {
  const complaints = await prisma.complaint.findMany({
    where: { status: { not: "CLOSED" } },
    include: { room: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Maintenance Tasks
      </h1>
      <div className="space-y-3">
        {complaints.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-3"
          >
            <div className="flex justify-between">
              <div>
                <span className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">{c.ticketCode}</span>
                <h2 className="font-semibold">{c.title} (Room {c.room.roomNumber})</h2>
              </div>
              <span className="text-xs font-semibold text-amber-500">{c.status}</span>
            </div>
            <p className="text-xs text-slate-500">{c.description}</p>
            <form action={updateComplaintStatusAction} className="flex gap-2">
              <input type="hidden" name="complaintId" value={c.id} />
              <select
                name="status"
                defaultValue={c.status}
                className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-1.5 text-xs"
              >
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
              <input
                name="adminResponse"
                placeholder="Work completed note"
                className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-1.5 text-xs"
              />
              <SubmitButton
                pendingText="Updating..."
                className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
              >
                Update
              </SubmitButton>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
