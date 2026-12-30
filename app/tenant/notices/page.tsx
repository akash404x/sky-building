import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantNoticesPage() {
  const notices = await prisma.announcement.findMany({
    orderBy: [{ isPinned: "desc" }, { publishDate: "desc" }],
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Building Notices
      </h1>
      <div className="space-y-3">
        {notices.map((n) => (
          <div
            key={n.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
          >
            <div className="flex justify-between items-center">
              <h2 className="font-semibold">{n.title}</h2>
              <span className="rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-500">
                {n.category}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{n.description}</p>
            <p className="mt-2 text-xs text-slate-500">{formatDateTimeIST(n.publishDate)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
