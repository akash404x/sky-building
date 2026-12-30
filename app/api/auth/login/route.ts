import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { recordAuditLog, setSessionCookie, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const limit = checkRateLimit(`login:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        tenantProfile: { select: { id: true } },
        staffProfile: { select: { id: true } },
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const ok = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      await recordAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "LOGIN_FAILED",
        entityType: "User",
        entityId: user.id,
      });
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Optional 2FA: only challenge when admin has enabled 2FA in /admin/settings
    if (
      (user.role === "SUPER_ADMIN" || user.role === "ADMIN") &&
      user.twoFactorEnabled &&
      user.twoFactorSecret
    ) {
      const secretKey = new TextEncoder().encode(getEnv().AUTH_SECRET);
      const challengeToken = await new SignJWT({ purpose: "2fa" })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(user.id)
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(secretKey);

      return NextResponse.json({
        requires2fa: true,
        challengeToken,
      });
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
      tenantId: user.tenantProfile?.id ?? null,
      staffId: user.staffProfile?.id ?? null,
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "LOGIN_SUCCESS",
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
    console.error("[auth/login]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
