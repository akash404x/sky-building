import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, setSessionCookie } from "@/lib/auth";
import { verifyTotpCode } from "@/lib/totp";

const schema = z.object({
  challengeToken: z.string().min(10),
  code: z.string().min(6).max(8),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification code format" }, { status: 400 });
    }

    const secretKey = new TextEncoder().encode(getEnv().AUTH_SECRET);
    let userId: string;
    let secret: string;
    try {
      const { payload } = await jwtVerify(parsed.data.challengeToken, secretKey);
      if (payload.purpose !== "2fa-setup" || !payload.sub || !payload.secret) {
        return NextResponse.json({ error: "Invalid 2FA setup session" }, { status: 401 });
      }
      userId = String(payload.sub);
      secret = String(payload.secret);
    } catch {
      return NextResponse.json(
        { error: "2FA setup session expired. Please sign in again." },
        { status: 401 }
      );
    }

    if (!verifyTotpCode(secret, parsed.data.code)) {
      return NextResponse.json(
        { error: "Invalid 6-digit authenticator code. Please try again." },
        { status: 401 }
      );
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorEnabled: true,
        twoFactorSecret: secret,
        lastLoginAt: new Date(),
      },
      include: {
        tenantProfile: { select: { id: true } },
        staffProfile: { select: { id: true } },
      },
    });

    await setSessionCookie({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      preferredLanguage: user.preferredLanguage,
      themePreference: user.themePreference,
      mustChangePassword: user.mustChangePassword,
      profileCompleted: user.profileCompleted,
      tenantId: user.tenantProfile?.id ?? null,
      staffId: user.staffProfile?.id ?? null,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "ADMIN_2FA_ENROLLED_ON_LOGIN",
      entityType: "User",
      entityId: user.id,
    });

    const redirectTo =
      user.mustChangePassword || !user.profileCompleted
        ? "/onboarding"
        : "/admin/dashboard";

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      redirectTo,
    });
  } catch (err) {
    console.error("[auth/2fa/verify-setup]", err);
    return NextResponse.json({ error: "2FA setup verification failed" }, { status: 500 });
  }
}
