import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Logo } from "@/components/brand/Logo";

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-[#030712]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0B142B]/90 backdrop-blur-xl p-8 text-center space-y-4">
        <div className="flex justify-center mb-2">
          <Logo href="/" />
        </div>
        <div className="mx-auto h-12 w-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Admin-Managed Password Reset
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          If you forgot your password, please contact the <strong>Sky Building Admin</strong> to enable password reset for your account.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Once the admin clicks <strong>Reset Password</strong>, go to the login page, enter your email address, and you will immediately see the option to create a new password.
        </p>
        <Link
          href="/login"
          className="mt-2 inline-block rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950"
        >
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}
