import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#020617]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">Terms of Residence</h1>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>1. Monthly room rent is fixed per tenancy agreement and due on the configured monthly due date.</p>
          <p>2. Electricity charges are calculated monthly based on verified room sub-meter readings and the configured rate.</p>
          <p>3. Security deposits are held separately and settled upon move-out after deducting any pending rent, final electricity charges, and approved damage repairs.</p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
