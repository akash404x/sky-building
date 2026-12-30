import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#020617] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo href="/" showTagline />
            <p className="mt-4 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Private residential rental building management platform with transparent monthly rent,
              verified electricity sub-meter billing, and instant digital receipts.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li><Link href="/about" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">About</Link></li>
              <li><Link href="/building" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Building Overview</Link></li>
              <li><Link href="/facilities" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Facilities</Link></li>
              <li><Link href="/available-rooms" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Available Rooms</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Portal & Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li><Link href="/login" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Tenant / Owner Login</Link></li>
              <li><Link href="/contact" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Room Enquiry</Link></li>
              <li><Link href="/privacy" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-sky-600 dark:hover:text-[#00BFFF]">Terms of Residence</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-slate-200 dark:border-[#1E3355] pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
          <p>© {new Date().getFullYear()} Sky Building. All rights reserved.</p>
          <p>Currency: INR (₹) • Timezone: Asia/Kolkata</p>
        </div>
      </div>
    </footer>
  );
}
