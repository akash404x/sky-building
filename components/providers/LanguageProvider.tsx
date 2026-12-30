"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import enMessages from "@/messages/en.json";
import hiMessages from "@/messages/hi.json";

export type Lang = "en" | "hi";

type Dictionary = typeof enMessages;

const dictionaries: Record<Lang, Dictionary> = {
  en: enMessages,
  hi: hiMessages,
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  toggleLang: () => void;
  dict: Dictionary;
  tRoute: (href: string, fallback: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
  dict: enMessages,
  tRoute: (_href, fallback) => fallback,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem("sb_lang");
    if (saved === "hi" || saved === "en") {
      setLangState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem("sb_lang", next);
    document.documentElement.lang = next;
  };

  const toggleLang = () => {
    setLang(lang === "en" ? "hi" : "en");
  };

  const dict = dictionaries[lang];

  const tRoute = (href: string, fallback: string) => {
    const routes = dict.routes as Record<string, string>;
    return routes[href] ?? fallback;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, dict, tRoute }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
