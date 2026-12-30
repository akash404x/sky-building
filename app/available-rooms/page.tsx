import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";

export const revalidate = 30;

export default async function AvailableRoomsPage() {
  const rooms = await prisma.room.findMany({
    where: {
      status: "VACANT",
      isPubliclyAvailable: true,
      isArchived: false,
    },
    include: { floor: true },
    orderBy: [{ floor: { floorNumber: "asc" } }, { roomNumber: "asc" }],
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#020617]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
            Available Rooms
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Only rooms marked publicly available and currently vacant are listed below.
          </p>
        </div>

        {rooms.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-10 text-center">
            <p className="text-slate-700 dark:text-slate-300 font-medium">
              No rooms are currently vacant.
            </p>
            <Link
              href="/contact"
              className="mt-4 inline-block rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950"
            >
              Join Waitlist
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      Room {room.roomNumber}
                    </h2>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-500">
                      Vacant
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {room.roomType} • {room.floor.name} • {room.roomSizeSqFt ?? 180} sq.ft
                  </p>
                  <p className="mt-4 text-2xl font-bold text-sky-600 dark:text-[#00BFFF]">
                    {formatINR(room.monthlyRentPaise)}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      {" "}
                      / month
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Security Deposit: {formatINR(room.securityDepositPaise)} • Electricity:{" "}
                    {formatINR(room.electricityRatePaise)}/unit
                  </p>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                    {room.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {room.facilities.map((f) => (
                      <span
                        key={f}
                        className="rounded-md border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/contact?roomId=${room.id}`}
                  className="mt-6 block w-full rounded-lg bg-sky-600 dark:bg-[#00BFFF] py-2.5 text-center text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90"
                >
                  Enquire for Room {room.roomNumber}
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
