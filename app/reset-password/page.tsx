import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-[#020617]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center">
        <div className="flex justify-center mb-6">
          <Logo href="/" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Set New Password
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Use your expiring invitation or password reset token link to set a new password.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950"
        >
          Go to Login
        </Link>
      </div>
    </div>
  );
}
