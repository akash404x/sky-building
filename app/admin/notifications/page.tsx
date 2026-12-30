import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateTimeIST } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminNotificationsPage() {
  const user = await getSessionUser();
  const notifications = user
    ? await prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 40,
      })
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
        Notifications
      </h1>
      {notifications.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center text-sm text-slate-500">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4"
            >
              <div className="flex justify-between text-xs text-slate-500">
                <span className="font-semibold text-sky-600 dark:text-[#00BFFF]">{n.type}</span>
                <span>{formatDateTimeIST(n.createdAt)}</span>
              </div>
              <h2 className="mt-1 font-semibold text-sm">{n.title}</h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
