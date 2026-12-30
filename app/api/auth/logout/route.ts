import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser, recordAuditLog } from "@/lib/auth";

export async function POST() {
  const user = await getSessionUser();
  if (user) {
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "LOGOUT",
      entityType: "User",
      entityId: user.id,
    });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
