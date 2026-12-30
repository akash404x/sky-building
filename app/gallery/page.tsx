import { getGalleryItems } from "@/lib/property";
import { PublicNavbar } from "@/components/public/PublicNavbar";
import { PublicFooter } from "@/components/public/PublicFooter";

export const revalidate = 30;

export default async function GalleryPage() {
  const items = await getGalleryItems();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#030712]">
      <PublicNavbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 sm:px-6 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50">
            Property Gallery
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Photos of Sky Building spaces and rooms.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No gallery photos uploaded yet. Property photos can be uploaded from the Admin Panel → Gallery section.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736]"
              >
                <div className="h-56 bg-slate-100 dark:bg-[#06122D] overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/gallery/${item.id}`}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    {item.title}
                  </p>
                  {item.subtitle && (
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <PublicFooter />
    </div>
  );
}
