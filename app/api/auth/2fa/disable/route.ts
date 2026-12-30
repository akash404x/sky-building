import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, recordAuditLog, requireRoles, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/totp";

const schema = z.object({
  password: z.string().min(1),
  code: z.string().min(6).max(8),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Password and 6-digit code are required" }, { status: 400 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true, twoFactorSecret: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const okPass = await verifyPassword(parsed.data.password, dbUser.passwordHash);
    if (!okPass) {
      return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
    }

    if (dbUser.twoFactorSecret && !verifyTotpCode(dbUser.twoFactorSecret, parsed.data.code)) {
      return NextResponse.json({ error: "Invalid 6-digit authenticator code" }, { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "ADMIN_2FA_DISABLED",
      entityType: "User",
      entityId: user.id,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to disable 2FA" }, { status: 500 });
  }
}
