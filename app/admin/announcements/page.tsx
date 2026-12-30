import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/utils";
import { createAnnouncementAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const announcements = await prisma.announcement.findMany({
    orderBy: [{ isPinned: "desc" }, { publishDate: "desc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Broadcast Announcements
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Publish notices to building residents.
        </p>
      </div>

      <form
        action={createAnnouncementAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold">New Announcement</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            name="title"
            required
            placeholder="Announcement Title"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <select
            name="category"
            defaultValue="GENERAL"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          >
            <option value="GENERAL">General</option>
            <option value="WATER">Water</option>
            <option value="ELECTRICITY">Electricity</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="RENT">Rent</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
        </div>
        <textarea
          name="description"
          required
          rows={3}
          placeholder="Notice details..."
          className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
        />
        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs">
            <input type="checkbox" name="isPinned" /> Pin notice
          </label>
          <SubmitButton
            pendingText="Publishing..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            Publish Notice
          </SubmitButton>
        </div>
      </form>

      <BulkDeleteSection
        entityType="announcements"
        allIds={announcements.map((a) => a.id)}
        label="announcements"
      >
        <div className="space-y-3">
          {announcements.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <BulkItemCheckbox id={a.id} />
                  <h3 className="font-semibold text-slate-900 dark:text-slate-50">{a.title}</h3>
                </div>
                <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-500">
                  {a.category}
                </span>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{a.description}</p>
              <p className="mt-2 text-xs text-slate-500">{formatDateTimeIST(a.publishDate)}</p>
            </div>
          ))}
        </div>
      </BulkDeleteSection>
    </div>
  );
}
