import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { STANDARD_ROOM_FACILITIES } from "@/lib/facilities";
import { createRoomAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
  BulkSelectAllCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

export default async function AdminRoomsPage() {
  const [floors, rooms] = await Promise.all([
    prisma.floor.findMany({
      include: { building: true },
      orderBy: [{ building: { createdAt: "asc" } }, { floorNumber: "asc" }],
    }),
    prisma.room.findMany({
      where: { isArchived: false },
      include: {
        building: true,
        floor: true,
        tenancies: { where: { status: "ACTIVE" }, include: { tenant: true } },
        meters: { where: { status: "ACTIVE" } },
      },
      orderBy: [{ building: { createdAt: "asc" } }, { roomNumber: "asc" }],
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Room Management
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage rooms across all buildings, monthly rent, security deposit, electricity rates, and public availability.
        </p>
      </div>

      {/* Add Room Form */}
      {floors.length > 0 && (
        <form
          action={createRoomAction}
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Add New Room
          </h2>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <select
              name="floorId"
              required
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              {floors.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.building.name} — {f.name}
                </option>
              ))}
            </select>
            <input
              name="roomNumber"
              required
              placeholder="Room # (e.g. T01)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="roomType"
              defaultValue="Single Studio"
              placeholder="Room Type"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="monthlyRent"
              type="number"
              required
              placeholder="Rent (₹)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="securityDeposit"
              type="number"
              required
              placeholder="Deposit (₹)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="electricityRate"
              type="number"
              step="0.5"
              defaultValue="8"
              placeholder="Rate ₹/unit"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              name="roomSizeSqFt"
              type="number"
              min={50}
              placeholder="Room Size (sq.ft, e.g. 180)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="description"
              placeholder="Short description (e.g. Spacious corner room with balcony)"
              className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-4">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Select Room Facilities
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
                    className="rounded border-slate-300"
                  />
                  <span>{facility}</span>
                </label>
              ))}
            </div>
            <input
              name="customFacilities"
              placeholder="Other facilities (comma-separated, e.g. Cooler, Curtains, Exhaust Fan)"
              className="mt-2 w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] px-3 py-2 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" name="isPubliclyAvailable" defaultChecked />
              List on public Available Rooms page when vacant
            </label>
            <SubmitButton
              pendingText="Creating Room..."
              className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
            >
              Create Room & Meter
            </SubmitButton>
          </div>
        </form>
      )}

      {/* Rooms Table */}
      <BulkDeleteSection
        entityType="rooms"
        allIds={rooms.filter((r) => r.tenancies.length === 0).map((r) => r.id)}
        label="vacant rooms"
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 w-10">
                  <BulkSelectAllCheckbox />
                </th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Floor</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Rent</th>
                <th className="px-4 py-3">Meter</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1E3355]">
              {rooms.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-[#06122D]/60">
                  <td className="px-4 py-3">
                    {r.tenancies.length === 0 ? <BulkItemCheckbox id={r.id} /> : null}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    <Link
                      href={`/admin/rooms/${r.id}`}
                      className="text-sky-600 dark:text-[#00BFFF] hover:underline"
                    >
                      {r.roomNumber}
                    </Link>
                    <span className="block text-[11px] text-slate-500 font-mono">
                      {r.roomCode}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-medium">{r.building.name}</span>
                    <span className="block text-slate-500">{r.floor.name}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{r.roomType}</td>
                  <td className="px-4 py-3 font-medium">{formatINR(r.monthlyRentPaise)}</td>
                  <td className="px-4 py-3 text-xs font-mono">
                    {r.meters[0]?.meterNumber ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {r.tenancies[0]?.tenant.fullName ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        r.status === "OCCUPIED"
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-slate-500/10 text-slate-400"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/rooms/${r.id}`}
                      className="rounded-md border border-slate-200 dark:border-[#1E3355] px-2.5 py-1 text-xs font-medium hover:border-sky-500"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </BulkDeleteSection>
    </div>
  );
}
