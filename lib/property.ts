import { prisma } from "@/lib/prisma";

export interface PropertyProfile {
  propertyName: string;
  ownerName: string;
  primaryPhone: string;
  alternatePhone: string;
  contactEmail: string;
  address: string;
  description: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  subtitle: string;
  storageKey: string;
  mimeType: string;
  fileSize: number;
  uploadedAt: string;
}

export async function getPropertyProfile(): Promise<PropertyProfile> {
  const [setting, building] = await Promise.all([
    prisma.systemSetting.findUnique({ where: { key: "property_profile" } }),
    prisma.building.findFirst({ where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } }),
  ]);

  const saved = (setting?.value ?? {}) as Partial<PropertyProfile>;

  return {
    propertyName: saved.propertyName || building?.name || "Sky Building",
    ownerName: saved.ownerName || building?.ownerName || "",
    primaryPhone: saved.primaryPhone || building?.contactNumber || "",
    alternatePhone: saved.alternatePhone || "",
    contactEmail: saved.contactEmail || building?.email || "",
    address: saved.address || building?.address || "",
    description:
      saved.description ||
      building?.description ||
      "Well-maintained private residential rooms with fixed monthly rent, transparent sub-meter electricity billing, and a seamless digital portal for residents.",
  };
}

export async function getGalleryItems(): Promise<GalleryItem[]> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: "property_gallery" },
  });
  const raw = setting?.value;
  if (!Array.isArray(raw)) return [];
  return raw as unknown as GalleryItem[];
}
