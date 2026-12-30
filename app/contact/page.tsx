import { prisma } from "@/lib/prisma";
import { getPropertyProfile } from "@/lib/property";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import { EnquiryForm } from "@/components/public/EnquiryForm";

export const dynamic = "force-dynamic";

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ roomId?: string }>;
}) {
  const sp = await searchParams;
  const [profile, rooms] = await Promise.all([
    getPropertyProfile(),
    prisma.room.findMany({
      where: { status: "VACANT", isPubliclyAvailable: true, isArchived: false },
      select: { id: true, roomNumber: true, roomType: true, monthlyRentPaise: true },
      orderBy: { roomNumber: "asc" },
    }),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#030712]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
          Contact & Room Enquiry
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Reach out to {profile.propertyName} for room availability, visits, or rental terms.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 text-sm space-y-3">
              <h2 className="font-semibold text-slate-900 dark:text-slate-50">
                Property Details
              </h2>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                {profile.propertyName}
              </p>
              {profile.ownerName && (
                <p className="text-slate-600 dark:text-slate-300">
                  Contact Person: {profile.ownerName}
                </p>
              )}
              {profile.address && (
                <p className="text-slate-500 dark:text-slate-400">{profile.address}</p>
              )}
              {profile.primaryPhone && (
                <p className="text-slate-500 dark:text-slate-400">
                  Phone:{" "}
                  <a
                    href={`tel:${profile.primaryPhone}`}
                    className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                  >
                    {profile.primaryPhone}
                  </a>
                </p>
              )}
              {profile.alternatePhone && (
                <p className="text-slate-500 dark:text-slate-400">
                  Alternate:{" "}
                  <a
                    href={`tel:${profile.alternatePhone}`}
                    className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                  >
                    {profile.alternatePhone}
                  </a>
                </p>
              )}
              {profile.contactEmail && (
                <p className="text-slate-500 dark:text-slate-400">
                  Email:{" "}
                  <a
                    href={`mailto:${profile.contactEmail}`}
                    className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                  >
                    {profile.contactEmail}
                  </a>
                </p>
              )}
            </div>
          </div>
          <div className="md:col-span-7 rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6">
            <EnquiryForm rooms={rooms} defaultRoomId={sp.roomId ?? ""} />
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
