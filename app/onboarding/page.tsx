import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { Logo } from "@/components/brand/Logo";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      role: true,
      email: true,
      mustChangePassword: true,
      profileCompleted: true,
    },
  });

  if (!dbUser) redirect("/login");

  if (!dbUser.mustChangePassword && dbUser.profileCompleted) {
    if (dbUser.role === "SUPER_ADMIN" || dbUser.role === "ADMIN") {
      redirect("/admin/dashboard");
    }
    if (dbUser.role === "STAFF") redirect("/staff/dashboard");
    redirect("/tenant/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#020617]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 shadow-sm">
        <div className="flex justify-center mb-6">
          <Logo href="/" />
        </div>
        <h1 className="text-xl font-bold text-center text-slate-900 dark:text-slate-50">
          Complete Your Account Setup
        </h1>
        <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400">
          Login ID: <span className="font-mono">{dbUser.email}</span> (used for sign-in only)
        </p>

        <OnboardingForm
          mustChangePassword={dbUser.mustChangePassword}
          needsProfile={dbUser.role === "TENANT" && !dbUser.profileCompleted}
        />
      </div>
    </div>
  );
}
