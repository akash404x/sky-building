"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  Building2,
  Calendar,
  CreditCard,
  DatabaseBackup,
  DoorOpen,
  FileSpreadsheet,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Megaphone,
  Moon,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  UserCheck,
  Wallet,
  Wrench,
  X,
  FolderLock,
  Layers,
} from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { LanguageToggle } from "@/components/ui/LanguageToggle";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  buildings: Building2,
  floors: Layers,
  rooms: DoorOpen,
  tenants: Users,
  meters: Gauge,
  billing: FileText,
  payments: CreditCard,
  receipts: Receipt,
  deposits: ShieldCheck,
  expenses: Wallet,
  reports: FileSpreadsheet,
  messages: MessageSquare,
  announcements: Megaphone,
  complaints: Wrench,
  documents: FolderLock,
  visitors: UserCheck,
  calendar: Calendar,
  notifications: Bell,
  activity: Activity,
  settings: Settings,
  backups: DatabaseBackup,
};

export function PortalShell({
  user,
  navItems,
  mobileBottomItems = [],
  unreadNotifications = 0,
  children,
}: {
  user: { fullName: string; email: string; role: string };
  navItems: NavItem[];
  mobileBottomItems?: NavItem[];
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { dict, tRoute } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-sky-500/15 bg-white dark:bg-[#060C1F]/95 backdrop-blur-xl">
        <div className="flex h-16 items-center px-5 border-b border-slate-200 dark:border-sky-500/15">
          <Logo href="/" size="sm" />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = iconMap[item.icon] ?? LayoutDashboard;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-sky-500/15 to-indigo-500/10 text-sky-600 dark:text-[#00D4FF] border border-sky-500/25 shadow-[0_0_16px_-6px_rgba(0,212,255,0.45)]"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{tRoute(item.href, item.label)}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-[#1E3355] p-4">
          <div className="mb-3">
            <p className="text-xs font-semibold truncate text-slate-900 dark:text-slate-100">
              {user.fullName}
            </p>
            <p className="text-[11px] truncate text-slate-500 dark:text-slate-400">
              {user.role.replace("_", " ")}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-[#1E3355] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#0B1736]"
          >
            <LogOut className="h-3.5 w-3.5" />
            {dict.nav.signOut}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white dark:bg-[#06122D] border-r border-slate-200 dark:border-[#1E3355]">
            <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-[#1E3355]">
              <Logo href="/" size="sm" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-slate-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = iconMap[item.icon] ?? LayoutDashboard;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-sky-500/10 text-sky-600 dark:text-[#00BFFF]"
                        : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{tRoute(item.href, item.label)}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 dark:border-[#1E3355] p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-[#1E3355] py-2 text-xs font-medium"
              >
                <LogOut className="h-3.5 w-3.5" />
                {dict.nav.signOut}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 dark:border-sky-500/15 bg-white/90 dark:bg-[#030712]/85 backdrop-blur-xl px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden rounded-lg border border-slate-200 dark:border-[#1E3355] p-2 text-slate-600 dark:text-slate-300"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
              {dict.nav.portalTitle} • {user.role.replace("_", " ")} Portal
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle />

            <Link
              href={user.role === "TENANT" ? "/tenant/notifications" : "/admin/notifications"}
              className="relative rounded-lg border border-slate-200 dark:border-[#1E3355] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0B1736]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 rounded-full bg-sky-600 dark:bg-[#00BFFF] px-1 text-[10px] font-bold text-white dark:text-slate-950 flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-slate-200 dark:border-[#1E3355] p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#0B1736]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation (Tenant & Quick Access) */}
        {mobileBottomItems.length > 0 && (
          <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-[#1E3355] bg-white/95 dark:bg-[#06122D]/95 backdrop-blur-md flex items-center justify-around py-2 px-2">
            {mobileBottomItems.map((item) => {
              const Icon = iconMap[item.icon] ?? LayoutDashboard;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
                    active
                      ? "text-sky-600 dark:text-[#00BFFF]"
                      : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tRoute(item.href, item.label)}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
