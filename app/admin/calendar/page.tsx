import { prisma } from "@/lib/prisma";
import { formatDateIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  const events = await prisma.calendarEvent.findMany({
    orderBy: { eventDate: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Building Calendar
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Rent due dates, agreement expirations, maintenance schedules, and reminders.
        </p>
      </div>

      <div className="space-y-3">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 flex items-center justify-between"
          >
            <div>
              <span className="text-[11px] font-semibold uppercase text-sky-600 dark:text-[#00BFFF]">
                {ev.eventType.replace("_", " ")}
              </span>
              <h2 className="font-semibold text-slate-900 dark:text-slate-50">{ev.title}</h2>
              <p className="text-xs text-slate-500">{ev.description}</p>
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {formatDateIST(ev.eventDate)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
