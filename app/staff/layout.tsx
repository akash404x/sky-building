import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PortalShell, type NavItem } from "@/components/layout/PortalShell";

const staffNavItems: NavItem[] = [
  { href: "/staff/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/staff/readings", label: "Meter Readings", icon: "meters" },
  { href: "/staff/tasks", label: "Maintenance Tasks", icon: "complaints" },
  { href: "/staff/profile", label: "Profile", icon: "tenants" },
];

export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "STAFF" && user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") {
    redirect("/unauthorized");
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return (
    <PortalShell
      user={user}
      navItems={staffNavItems}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </PortalShell>
  );
}
