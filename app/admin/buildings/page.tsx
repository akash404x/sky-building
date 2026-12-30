import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { createBuildingAction } from "@/app/admin/actions";
import { BuildingActions } from "@/components/admin/BuildingActions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminBuildingsPage() {
  const buildings = await prisma.building.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      floors: {
        orderBy: { floorNumber: "asc" },
        include: {
          rooms: {
            where: { isArchived: false },
            orderBy: { roomNumber: "asc" },
            include: {
              tenancies: {
                where: { status: "ACTIVE" },
                include: { tenant: true },
              },
              bills: {
                orderBy: { createdAt: "desc" },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Buildings & Digital Map
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Add and manage multiple buildings, floors, and view live room occupancy status.
        </p>
      </div>

      {/* Add New Building Form */}
      <form
        action={createBuildingAction}
        className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          Add New Building
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            name="name"
            required
            placeholder="Building Name (e.g. Sky Building 2)"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <input
            name="address"
            required
            placeholder="Building Address"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <input
            name="ownerName"
            placeholder="Owner Name"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <input
            name="contactNumber"
            placeholder="Contact Number"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <input
            name="email"
            type="email"
            placeholder="Building Email (optional)"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <input
            name="totalFloors"
            type="number"
            min={1}
            max={50}
            defaultValue={3}
            required
            placeholder="Number of Floors"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
        </div>
        <SubmitButton
          pendingText="Creating Building..."
          className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
        >
          Add Building & Create Floors
        </SubmitButton>
      </form>

      <div className="flex flex-wrap gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-500">
          Settled
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-amber-500">
          Unpaid (Not Overdue)
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-red-500">
          Overdue
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/40 px-3 py-1 text-slate-500">
          Vacant
        </span>
      </div>

      {buildings.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center text-sm text-slate-500">
          No buildings created yet. Use the form above to add your first building.
        </div>
      ) : (
        <div className="space-y-8">
          {buildings.map((building) => (
            <div key={building.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-[#1E3355] pb-2">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    {building.name}{" "}
                    <span className="font-mono text-xs text-sky-600 dark:text-[#00BFFF]">
                      ({building.code})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    {building.address} • {building.floors.length} floors
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/admin/floors"
                    className="text-xs font-medium text-sky-600 dark:text-[#00BFFF] hover:underline"
                  >
                    + Add Floor
                  </Link>
                  <BuildingActions
                    building={{
                      id: building.id,
                      code: building.code,
                      name: building.name,
                      address: building.address,
                      ownerName: building.ownerName,
                      contactNumber: building.contactNumber,
                      email: building.email,
                    }}
                  />
                </div>
              </div>

              {building.floors.map((floor) => (
                <div
                  key={floor.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                        {floor.name}
                      </h3>
                      <p className="text-xs text-slate-500">{floor.rooms.length} rooms</p>
                    </div>
                  </div>

                  {floor.rooms.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No rooms added on this floor yet.{" "}
                      <Link href="/admin/rooms" className="text-sky-600 dark:text-[#00BFFF] underline">
                        Add Room
                      </Link>
                    </p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {floor.rooms.map((room) => {
                        const tenancy = room.tenancies[0];
                        const bill = room.bills[0];

                        let cardStyle =
                          "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#06122D]";
                        let badge = "VACANT";
                        let badgeStyle =
                          "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300";

                        if (room.status === "OCCUPIED") {
                          if (bill?.status === "OVERDUE") {
                            cardStyle = "border-red-500/40 bg-red-500/5";
                            badge = "OVERDUE";
                            badgeStyle = "bg-red-500/15 text-red-500";
                          } else if (bill && bill.balancePaise > 0) {
                            cardStyle = "border-amber-500/40 bg-amber-500/5";
                            badge = "UNPAID";
                            badgeStyle = "bg-amber-500/15 text-amber-500";
                          } else {
                            cardStyle = "border-emerald-500/40 bg-emerald-500/5";
                            badge = "SETTLED";
                            badgeStyle = "bg-emerald-500/15 text-emerald-500";
                          }
                        }

                        return (
                          <Link
                            key={room.id}
                            href={`/admin/rooms/${room.id}`}
                            className={`rounded-xl border p-4 transition-colors hover:border-sky-500 ${cardStyle}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-lg font-bold text-slate-900 dark:text-slate-50">
                                {room.roomNumber}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
                              >
                                {badge}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {room.roomType} • {formatINR(room.monthlyRentPaise)}/mo
                            </p>
                            <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                              {tenancy ? tenancy.tenant.fullName : "Available for Rent"}
                            </p>
                            {bill && bill.balancePaise > 0 && (
                              <p className="mt-1 text-xs font-semibold text-amber-500">
                                Due: {formatINR(bill.balancePaise)}
                              </p>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
