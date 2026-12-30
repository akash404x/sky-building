export const STANDARD_ROOM_FACILITIES = [
  "Attached Washroom",
  "Sub-Meter",
  "Ceiling Fan",
  "LED Lighting",
  "Wi-Fi",
  "Air Conditioner (AC)",
  "Geyser / Hot Water",
  "Bed & Mattress",
  "Wardrobe / Almirah",
  "Study Table & Chair",
  "Balcony",
  "Kitchenette",
  "RO Drinking Water",
  "Power Backup",
  "Two-Wheeler Parking",
] as const;

export function parseFacilitiesFromForm(formData: FormData): string[] {
  const selected = formData
    .getAll("facilities")
    .map((v) => String(v).trim())
    .filter(Boolean);

  const customRaw = String(formData.get("customFacilities") ?? "");
  const custom = customRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return Array.from(new Set([...selected, ...custom]));
}
