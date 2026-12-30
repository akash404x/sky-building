import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Droplets,
  FileCheck2,
  ShieldCheck,
  Sparkles,
  Wifi,
  Zap,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getPropertyProfile } from "@/lib/property";
import { formatINR } from "@/lib/money";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";
import { EnquiryForm } from "@/components/public/EnquiryForm";

export const revalidate = 30;

export default async function HomePage() {
  const [profile, buildings, availableRooms] = await Promise.all([
    getPropertyProfile(),
    prisma.building.findMany({
      where: { status: "ACTIVE" },
      include: { _count: { select: { floors: true } } },
    }),
    prisma.room.findMany({
      where: {
        status: "VACANT",
        isPubliclyAvailable: true,
        isArchived: false,
      },
      include: { floor: true },
      orderBy: { roomNumber: "asc" },
    }),
  ]);
  const building = buildings[0];
  const totalFloors = buildings.reduce((sum, b) => sum + b._count.floors, 0);

  const facilities = [
    {
      icon: Zap,
      title: "Individual Sub-Meters",
      desc: "Transparent monthly electricity billing based on verified meter readings.",
    },
    {
      icon: Droplets,
      title: "24/7 Water Supply",
      desc: "Reliable municipal & overhead tank water management across all floors.",
    },
    {
      icon: ShieldCheck,
      title: "CCTV & Secure Access",
      desc: "Monitored common areas, visitor tracking, and digital tenant records.",
    },
    {
      icon: Wifi,
      title: "High-Speed Wi-Fi",
      desc: "Building-wide broadband readiness for remote work and study.",
    },
    {
      icon: FileCheck2,
      title: "Instant Digital Receipts",
      desc: "Every rent and electricity payment generates a verifiable PDF receipt.",
    },
    {
      icon: Sparkles,
      title: "Prompt Maintenance",
      desc: "Raise complaints from your mobile portal and track live resolution status.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#030712]">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200 dark:border-sky-500/15 bg-white dark:bg-gradient-to-b dark:from-[#060C1F] dark:to-[#030712]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:grid lg:grid-cols-12 lg:gap-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-600 dark:text-[#00D4FF] shadow-[0_0_20px_-6px_rgba(0,212,255,0.5)]">
                <Building2 className="h-3.5 w-3.5" />
                {profile.propertyName} • Private Residential Living
              </div>
              <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-5xl lg:text-6xl">
                Smart Living.{" "}
                <span className="bg-gradient-to-r from-sky-500 via-[#00D4FF] to-indigo-400 bg-clip-text text-transparent">
                  Smarter Management.
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                {profile.description}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/available-rooms"
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-[#00D4FF] px-5 py-3 text-sm font-semibold text-white dark:text-slate-950 shadow-[0_0_24px_-6px_rgba(0,212,255,0.6)] hover:opacity-95 transition-opacity"
                >
                  View Available Rooms ({availableRooms.length})
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-sky-500/25 bg-slate-50 dark:bg-[#0B142B] px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#00D4FF]/60 transition-colors"
                >
                  Resident & Owner Portal
                </Link>
              </div>
            </div>

            <div className="mt-12 lg:mt-0 lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#0B1736] p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1E3355] pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Building Snapshot
                    </p>
                    <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {building?.name ?? "Sky Building"}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-500">
                    Active
                  </span>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] p-3.5">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Floors</dt>
                    <dd className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-50">
                      {totalFloors || building?.totalFloors || 0}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] p-3.5">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Vacant Rooms</dt>
                    <dd className="mt-1 text-xl font-bold text-sky-600 dark:text-[#00BFFF]">
                      {availableRooms.length}
                    </dd>
                  </div>
                  <div className="col-span-2 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] p-3.5">
                    <dt className="text-xs text-slate-500 dark:text-slate-400">Location</dt>
                    <dd className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                      {profile.address || "Configure address in Admin Settings"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Facilities */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
              Designed for Comfortable, Transparent Living
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Every resident enjoys clear monthly billing, verified meter readings, and direct owner communication.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6"
                >
                  <div className="h-10 w-10 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-600 dark:text-[#00BFFF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-50">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Available Rooms Preview */}
        <section className="border-t border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
                  Available Rooms
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Live availability updated directly from building records.
                </p>
              </div>
              <Link
                href="/available-rooms"
                className="text-sm font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
              >
                See all available rooms →
              </Link>
            </div>

            {availableRooms.length === 0 ? (
              <div className="mt-8 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#0B1736] p-8 text-center text-sm text-slate-600 dark:text-slate-400">
                All rooms are currently occupied. Submit an enquiry below to join the waitlist.
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {availableRooms.slice(0, 3).map((room) => (
                  <div
                    key={room.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#0B1736] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-slate-900 dark:text-slate-50">
                          Room {room.roomNumber}
                        </span>
                        <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-500">
                          Available
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {room.roomType} • {room.floor.name}
                      </p>
                      <p className="mt-4 text-2xl font-bold text-sky-600 dark:text-[#00BFFF]">
                        {formatINR(room.monthlyRentPaise)}
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          {" "}
                          / month
                        </span>
                      </p>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {room.facilities.slice(0, 4).map((f) => (
                          <span
                            key={f}
                            className="rounded-md border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300"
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
                      Enquire Now
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Contact / Enquiry */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
                Schedule a Room Visit
              </h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Interested in renting a room at Sky Building? Send an enquiry with your preferred move-in date and our property manager will respond promptly.
              </p>
              <div className="mt-6 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 text-sm space-y-2">
                <p className="font-semibold text-slate-900 dark:text-slate-50">
                  {profile.propertyName}
                </p>
                {profile.ownerName && (
                  <p className="text-slate-600 dark:text-slate-300">
                    Contact Person: {profile.ownerName}
                  </p>
                )}
                {profile.address && (
                  <p className="text-slate-600 dark:text-slate-400">
                    {profile.address}
                  </p>
                )}
                {profile.primaryPhone && (
                  <p className="text-slate-600 dark:text-slate-400">
                    Contact: {profile.primaryPhone}
                    {profile.alternatePhone ? ` / ${profile.alternatePhone}` : ""}
                  </p>
                )}
              </div>
            </div>
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 sm:p-8">
              <EnquiryForm rooms={availableRooms} />
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
