import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { recordAuditLog, setSessionCookie } from "@/lib/auth";
import { verifyTotpCode } from "@/lib/totp";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  challengeToken: z.string().min(10),
  code: z.string().min(6).max(8),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const limit = checkRateLimit(`2fa:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification code format" }, { status: 400 });
    }

    const secretKey = new TextEncoder().encode(getEnv().AUTH_SECRET);
    let userId: string;
    try {
      const { payload } = await jwtVerify(parsed.data.challengeToken, secretKey);
      if (payload.purpose !== "2fa" || !payload.sub) {
        return NextResponse.json({ error: "Invalid 2FA session" }, { status: 401 });
      }
      userId = String(payload.sub);
    } catch {
      return NextResponse.json(
        { error: "2FA session expired. Please sign in again." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tenantProfile: { select: { id: true } },
        staffProfile: { select: { id: true } },
      },
    });

    if (!user || !user.isActive || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return NextResponse.json({ error: "Invalid 2FA state" }, { status: 401 });
    }

    const validCode = verifyTotpCode(user.twoFactorSecret, parsed.data.code);
    if (!validCode) {
      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "LOGIN_2FA_FAILED",
        entityType: "User",
        entityId: user.id,
      });
      return NextResponse.json({ error: "Invalid 6-digit authenticator code" }, { status: 401 });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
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
      action: "LOGIN_SUCCESS_2FA",
      entityType: "User",
      entityId: user.id,
    });

    const redirectTo =
      user.mustChangePassword || !user.profileCompleted
        ? "/onboarding"
        : user.role === "SUPER_ADMIN" || user.role === "ADMIN"
        ? "/admin/dashboard"
        : user.role === "STAFF"
        ? "/staff/dashboard"
        : "/tenant/dashboard";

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
    console.error("[auth/2fa/verify]", err);
    return NextResponse.json({ error: "2FA verification failed" }, { status: 500 });
  }
}
