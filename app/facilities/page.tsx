import { prisma } from "@/lib/prisma";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import { CheckCircle2 } from "lucide-react";

export const revalidate = 60;

export default async function FacilitiesPage() {
  const building = await prisma.building.findFirst({ where: { status: "ACTIVE" } });
  const facilities = building?.facilities ?? [
    "24/7 Water Supply",
    "Individual Sub-Meters",
    "CCTV Surveillance",
    "High-Speed Wi-Fi",
    "Two-Wheeler Parking",
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#020617]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-12 sm:px-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
            Building Facilities
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Amenities and infrastructure available to residents at Sky Building.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((item) => (
            <div
              key={item}
              className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-sky-600 dark:text-[#00BFFF]" />
              <span className="font-medium text-slate-900 dark:text-slate-100">{item}</span>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
