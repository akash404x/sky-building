import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortalShell, type NavItem } from "@/components/layout/PortalShell";

const tenantNavItems: NavItem[] = [
  { href: "/tenant/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/tenant/current-bill", label: "Current Bill", icon: "billing" },
  { href: "/tenant/my-room", label: "My Room", icon: "rooms" },
  { href: "/tenant/electricity", label: "Electricity", icon: "meters" },
  { href: "/tenant/payments", label: "Payments", icon: "payments" },
  { href: "/tenant/receipts", label: "Receipts", icon: "receipts" },
  { href: "/tenant/deposit", label: "Security Deposit", icon: "deposits" },
  { href: "/tenant/messages", label: "Messages", icon: "messages" },
  { href: "/tenant/complaints", label: "Complaints", icon: "complaints" },
  { href: "/tenant/notices", label: "Notices", icon: "announcements" },
  { href: "/tenant/documents", label: "Documents", icon: "documents" },
  { href: "/tenant/visitors", label: "Visitors", icon: "visitors" },
  { href: "/tenant/profile", label: "Profile", icon: "tenants" },
];

const mobileBottomItems: NavItem[] = [
  { href: "/tenant/dashboard", label: "Home", icon: "dashboard" },
  { href: "/tenant/current-bill", label: "Bill", icon: "billing" },
  { href: "/tenant/receipts", label: "Receipts", icon: "receipts" },
  { href: "/tenant/messages", label: "Chat", icon: "messages" },
  { href: "/tenant/complaints", label: "Help", icon: "complaints" },
];

export default async function TenantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "TENANT" && user.role !== "FAMILY_MEMBER") {
    redirect("/unauthorized");
  }

  if (user.mustChangePassword || user.profileCompleted === false) {
    redirect("/onboarding");
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return (
    <PortalShell
      user={user}
      navItems={tenantNavItems}
      mobileBottomItems={mobileBottomItems}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </PortalShell>
  );
}
