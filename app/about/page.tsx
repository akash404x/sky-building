import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#020617]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
          About Sky Building
        </h1>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
          Sky Building is a private residential rental property designed for clarity, comfort, and
          transparent digital management. Each room has a fixed monthly rent and an individual
          electricity sub-meter so residents pay only for verified consumption.
        </p>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            Smart Living. Smarter Management.
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            From digital onboarding and monthly bill breakdowns to instant verifiable PDF receipts
            and maintenance tracking, Sky Building keeps every record clear for both residents and the property owner.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
