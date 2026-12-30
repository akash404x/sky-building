"use client";

import { Languages } from "lucide-react";
import { useLanguage } from "@/components/providers/LanguageProvider";

export function LanguageToggle() {
  const { lang, toggleLang } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={lang === "en" ? "Switch language to Hindi" : "Switch language to English"}
      title={lang === "en" ? "हिंदी में बदलें" : "Switch to English"}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#1E3355] px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0B1736] transition-colors"
    >
      <Languages className="h-3.5 w-3.5 text-sky-600 dark:text-[#00BFFF]" />
      <span>{lang === "en" ? "हिंदी" : "EN"}</span>
    </button>
  );
}
