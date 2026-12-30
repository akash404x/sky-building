import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#020617]">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center">
        <div className="flex justify-center mb-6">
          <Logo href="/" />
        </div>
        <p className="text-4xl font-bold text-sky-600 dark:text-[#00BFFF]">404</p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2.5 text-sm font-medium text-white dark:text-slate-950"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
