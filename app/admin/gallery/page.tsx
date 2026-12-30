import { getGalleryItems } from "@/lib/property";
import { GalleryManager } from "@/components/admin/GalleryManager";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const items = await getGalleryItems();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Property Gallery Manager
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Upload and manage photos displayed on the public Gallery page (stored in Cloudflare R2).
        </p>
      </div>
      <GalleryManager initialItems={items} />
    </div>
  );
}
