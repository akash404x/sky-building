import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#020617]">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          You do not have permission to view this page. Please sign in with an authorized account.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-medium text-white dark:text-slate-950"
          >
            Sign In
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
