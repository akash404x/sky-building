import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, recordAuditLog, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/totp";

const schema = z.object({
  secret: z.string().min(16),
  code: z.string().min(6).max(8),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid 2FA verification data" }, { status: 400 });
    }

    const valid = verifyTotpCode(parsed.data.secret, parsed.data.code);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid 6-digit code. Check your authenticator app time and try again." },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: true,
        twoFactorSecret: parsed.data.secret,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "ADMIN_2FA_ENABLED",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to enable 2FA" }, { status: 500 });
  }
}
