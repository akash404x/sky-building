import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getPropertyProfile } from "@/lib/property";
import { Admin2faSettings } from "@/components/admin/Admin2faSettings";
import { PropertySettingsCard } from "@/components/admin/PropertySettingsCard";
import { updatePropertySettingsAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getSessionUser();
  const [profile, setting, dbUser] = await Promise.all([
    getPropertyProfile(),
    prisma.systemSetting.findUnique({ where: { key: "building_preferences" } }),
    session
      ? prisma.user.findUnique({
          where: { id: session.id },
          select: { twoFactorEnabled: true },
        })
      : null,
  ]);

  const prefs = (setting?.value ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Property Details & System Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Choose which owner/contact number, email, and address are shown publicly across the website (even when multiple admins exist).
        </p>
      </div>

      <PropertySettingsCard
        initialProfile={profile}
        initialPrefs={{
          defaultDueDay: Number(prefs.defaultDueDay ?? 5),
          allowPartialPayments: prefs.allowPartialPayments !== false,
        }}
        action={updatePropertySettingsAction}
      />

      <Admin2faSettings initialEnabled={Boolean(dbUser?.twoFactorEnabled)} />

      <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-5 text-xs text-slate-600 dark:text-slate-300">
        <strong>Administrative Compliance Note:</strong> Configure electricity sub-meter billing rates and data retention policies in accordance with applicable local electricity regulations and privacy laws.
      </div>
    </div>
  );
}
