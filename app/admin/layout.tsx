import { redirect } from "next/navigation";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortalShell, type NavItem } from "@/components/layout/PortalShell";

const adminNavItems: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/buildings", label: "Buildings & Map", icon: "buildings" },
  { href: "/admin/floors", label: "Floors", icon: "floors" },
  { href: "/admin/rooms", label: "Rooms", icon: "rooms" },
  { href: "/admin/tenants", label: "Tenants", icon: "tenants" },
  { href: "/admin/meters", label: "Meters", icon: "meters" },
  { href: "/admin/readings", label: "Meter Readings", icon: "meters" },
  { href: "/admin/billing", label: "Monthly Billing", icon: "billing" },
  { href: "/admin/payments", label: "Payments", icon: "payments" },
  { href: "/admin/receipts", label: "Receipts", icon: "receipts" },
  { href: "/admin/deposits", label: "Security Deposits", icon: "deposits" },
  { href: "/admin/expenses", label: "Expenses", icon: "expenses" },
  { href: "/admin/reports", label: "Reports & Export", icon: "reports" },
  { href: "/admin/audit", label: "Financial Ledger", icon: "reports" },
  { href: "/admin/messages", label: "Messages", icon: "messages" },
  { href: "/admin/announcements", label: "Announcements", icon: "announcements" },
  { href: "/admin/complaints", label: "Complaints", icon: "complaints" },
  { href: "/admin/documents", label: "Document Vault", icon: "documents" },
  { href: "/admin/gallery", label: "Gallery", icon: "buildings" },
  { href: "/admin/visitors", label: "Visitors", icon: "visitors" },
  { href: "/admin/calendar", label: "Calendar", icon: "calendar" },
  { href: "/admin/staff", label: "Staff", icon: "tenants" },
  { href: "/admin/activity", label: "Activity Logs", icon: "activity" },
  { href: "/admin/storage", label: "Space & Storage", icon: "backups" },
  { href: "/admin/backups", label: "Backups & DR", icon: "backups" },
  { href: "/admin/system-health", label: "System Health", icon: "activity" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (!isAdminRole(user.role)) {
    redirect("/unauthorized");
  }

  if (user.mustChangePassword) {
    redirect("/onboarding");
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return (
    <PortalShell
      user={user}
      navItems={adminNavItems}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </PortalShell>
  );
}
