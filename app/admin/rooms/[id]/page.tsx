import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import { STANDARD_ROOM_FACILITIES } from "@/lib/facilities";
import { updateRoomAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminRoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [room, floors] = await Promise.all([
    prisma.room.findUnique({
      where: { id },
      include: {
        building: true,
        floor: true,
        tenancies: {
          include: { tenant: true },
          orderBy: { joiningDate: "desc" },
        },
        meters: {
          include: {
            readings: { orderBy: { readingDate: "desc" }, take: 6 },
          },
        },
      },
    }),
    prisma.floor.findMany({
      include: { building: true },
      orderBy: [{ building: { createdAt: "asc" } }, { floorNumber: "asc" }],
    }),
  ]);

  if (!room) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/rooms" className="text-xs text-sky-600 dark:text-[#00BFFF] hover:underline">
            ← Back to Rooms
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
            Room {room.roomNumber} ({room.roomCode})
          </h1>
          <p className="text-sm text-slate-500">
            {room.building.name} • {room.roomType} • {room.floor.name} • Status: {room.status}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Monthly Rent</p>
          <p className="text-xl font-bold text-sky-600 dark:text-[#00BFFF]">
            {formatINR(room.monthlyRentPaise)}
          </p>
        </div>
      </div>

      {/* Edit Room Form */}
      <form
        action={updateRoomAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Edit Room Details
        </h2>
        <input type="hidden" name="roomId" value={room.id} />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium mb-1">Building & Floor</label>
            <select
              name="floorId"
              defaultValue={room.floorId}
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              {floors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.building.name} — {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Room Number</label>
            <input
              name="roomNumber"
              defaultValue={room.roomNumber}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Room Type</label>
            <input
              name="roomType"
              defaultValue={room.roomType}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Status</label>
            <select
              name="status"
              defaultValue={room.status}
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              <option value="VACANT">VACANT</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="RESERVED">RESERVED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium mb-1">Monthly Rent (₹)</label>
            <input
              name="monthlyRent"
              type="number"
              step="1"
              defaultValue={room.monthlyRentPaise / 100}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Security Deposit (₹)</label>
            <input
              name="securityDeposit"
              type="number"
              step="1"
              defaultValue={room.securityDepositPaise / 100}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Electricity Rate (₹/unit)</label>
            <input
              name="electricityRate"
              type="number"
              step="0.5"
              defaultValue={room.electricityRatePaise / 100}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Size (sq.ft)</label>
            <input
              name="roomSizeSqFt"
              type="number"
              defaultValue={room.roomSizeSqFt ?? ""}
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <input
              name="description"
              defaultValue={room.description}
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Maintenance Notes</label>
            <input
              name="maintenanceNotes"
              defaultValue={room.maintenanceNotes}
              className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-4">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Room Facilities
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {STANDARD_ROOM_FACILITIES.map((facility) => (
              <label
                key={facility}
                className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <input
                  type="checkbox"
                  name="facilities"
                  value={facility}
                  defaultChecked={room.facilities.includes(facility)}
                  className="rounded border-slate-300"
                />
                <span>{facility}</span>
              </label>
            ))}
          </div>
          <input
            name="customFacilities"
            defaultValue={room.facilities
              .filter(
                (f) =>
                  !(STANDARD_ROOM_FACILITIES as readonly string[]).includes(f)
              )
              .join(", ")}
            placeholder="Other custom facilities (comma-separated)"
            className="mt-2 w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              name="isPubliclyAvailable"
              defaultChecked={room.isPubliclyAvailable}
            />
            List on public Available Rooms page when vacant
          </label>
          <SubmitButton
            pendingText="Saving..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            Save Room Changes
          </SubmitButton>
        </div>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <h2 className="text-sm font-semibold mb-3">Tenancy History</h2>
          {room.tenancies.length === 0 ? (
            <p className="text-xs text-slate-500">No tenancies recorded.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {room.tenancies.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
                >
                  <div>
                    <Link
                      href={`/admin/tenants/${t.tenant.id}`}
                      className="font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
                    >
                      {t.tenant.fullName}
                    </Link>
                    <p className="text-slate-500">Joined {formatDateIST(t.joiningDate)}</p>
                  </div>
                  <span className="font-medium">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5">
          <h2 className="text-sm font-semibold mb-3">Recent Meter Readings</h2>
          {room.meters[0]?.readings.length ? (
            <div className="space-y-2 text-xs">
              {room.meters[0].readings.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-[#1E3355] p-3"
                >
                  <div>
                    <p className="font-semibold">{r.billingPeriod}</p>
                    <p className="text-slate-500">
                      {r.previousReading} → {r.currentReading} ({r.consumedUnits} units)
                    </p>
                  </div>
                  <p className="font-bold">{formatINR(r.amountPaise)}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No meter readings yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
