import { prisma } from "@/lib/prisma";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";

export const revalidate = 30;

export default async function BuildingPage() {
  const buildings = await prisma.building.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: {
      floors: {
        orderBy: { floorNumber: "asc" },
        include: {
          _count: { select: { rooms: true } },
        },
      },
    },
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#030712]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 sm:px-6 space-y-12">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
            Buildings Overview
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Showing all {buildings.length} active {buildings.length === 1 ? "building" : "buildings"} and floor details.
          </p>
        </div>

        {buildings.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center text-sm text-slate-500">
            No buildings added yet.
          </div>
        ) : (
          buildings.map((building) => (
            <section key={building.id} className="space-y-4">
              <div className="border-b border-slate-200 dark:border-[#1E3355] pb-3">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {building.name}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {building.address}
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {building.floors.map((floor) => (
                  <div
                    key={floor.id}
                    className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-6"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wider text-sky-600 dark:text-[#00BFFF]">
                      Floor {floor.floorNumber}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-50">
                      {floor.name}
                    </h3>
                    {floor.description && (
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                        {floor.description}
                      </p>
                    )}
                    <p className="mt-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Units: {floor._count.rooms}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
