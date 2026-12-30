import en from "@/messages/en.json";
import hi from "@/messages/hi.json";

export type SupportedLocale = "en" | "hi";

const dictionaries = { en, hi } as const;

export function getDictionary(locale: string | undefined | null) {
  if (locale === "hi") return dictionaries.hi;
  return dictionaries.en;
}
