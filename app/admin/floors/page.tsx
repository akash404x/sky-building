import { prisma } from "@/lib/prisma";
import { createFloorAction } from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function AdminFloorsPage() {
  const [buildings, floors] = await Promise.all([
    prisma.building.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.floor.findMany({
      include: {
        building: true,
        _count: { select: { rooms: true } },
      },
      orderBy: [{ building: { createdAt: "asc" } }, { floorNumber: "asc" }],
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Floors</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Add floors to any building and view room counts.
        </p>
      </div>

      {buildings.length > 0 && (
        <form
          action={createFloorAction}
          className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold">Add Floor to Building</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <select
              name="buildingId"
              required
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              name="floorNumber"
              type="number"
              required
              placeholder="Floor # (e.g. 3)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="name"
              required
              placeholder="Floor Name (e.g. Third Floor)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
            <input
              name="description"
              placeholder="Description (optional)"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
            />
          </div>
          <SubmitButton
            pendingText="Adding Floor..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-xs font-semibold text-white dark:text-slate-950"
          >
            Add Floor
          </SubmitButton>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {floors.map((f) => (
          <div
            key={f.id}
            className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-[#00BFFF]">
              {f.building.name} • Floor #{f.floorNumber}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-50">
              {f.name}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {f.description || "—"}
            </p>
            <p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
              Rooms: {f._count.rooms}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
