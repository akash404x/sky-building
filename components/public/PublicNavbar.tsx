"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LanguageToggle } from "@/components/ui/LanguageToggle";

const navLinks = [
  { href: "/", key: "home" as const },
  { href: "/building", key: "building" as const },
  { href: "/facilities", key: "facilities" as const },
  { href: "/available-rooms", key: "availableRooms" as const },
  { href: "/gallery", key: "gallery" as const },
  { href: "/contact", key: "contact" as const },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { dict } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-[#1E3355] bg-white/90 dark:bg-[#020617]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Logo href="/" />

        <nav className="hidden md:flex items-center gap-6">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? "text-sky-600 dark:text-[#00BFFF]"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {dict.nav[item.key]}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <LanguageToggle />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0B1736]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/login"
            className="hidden sm:inline-flex items-center rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
          >
            {dict.nav.login}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="md:hidden rounded-lg border border-slate-200 dark:border-[#1E3355] p-2 text-slate-600 dark:text-slate-300"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0B1736]"
            >
              {dict.nav[item.key]}
            </Link>
          ))}
          <Link
            href="/login"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3 py-2.5 text-center text-sm font-semibold text-white dark:text-slate-950"
          >
            {dict.nav.login}
          </Link>
        </div>
      )}
    </header>
  );
}
