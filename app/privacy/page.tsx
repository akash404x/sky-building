import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#020617]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-12 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">Privacy Policy</h1>
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            Sky Building collects only the minimal personal information required to manage residential tenancies, monthly rent, electricity sub-meter billing, receipts, and building maintenance.
          </p>
          <p>
            Tenant profiles, bills, payment histories, messages, and uploaded documents are stored privately and protected by role-based access control. Tenants can only access their own records.
          </p>
          <p>
            Financial ledger records and receipts are retained for accounting and audit integrity even after a tenancy ends, while unnecessary personal documents are subject to configurable retention policies.
          </p>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
