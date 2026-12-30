import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function StaffProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const staff = await prisma.staffProfile.findUnique({ where: { userId: user.id } });

  return (
    <div className="space-y-6 max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Staff Profile</h1>
      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-2 text-sm">
        <p><span className="text-slate-500">Name:</span> {user.fullName}</p>
        <p><span className="text-slate-500">Email:</span> {user.email}</p>
        <p><span className="text-slate-500">Staff Code:</span> {staff?.staffCode ?? "—"}</p>
        <p><span className="text-slate-500">Designation:</span> {staff?.designation ?? "Staff"}</p>
      </div>
    </div>
  );
}
