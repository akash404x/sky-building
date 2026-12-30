import { NextRequest, NextResponse } from "next/server";
import { SignJWT } from "jose";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { hashPassword, recordAuditLog, setSessionCookie } from "@/lib/auth";

const schema = z.object({
  email: z.string().email(),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const limit = checkRateLimit(`complete-reset:${ip}`, 15, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid password format" },
        { status: 400 }
      );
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
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    if (!user.passwordResetAllowed) {
      return NextResponse.json(
        { error: "Password reset is not enabled for this account. Please ask an admin." },
        { status: 403 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetAllowed: false,
        mustChangePassword: false,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "PASSWORD_RESET_COMPLETED",
      entityType: "User",
      entityId: user.id,
    });

    // If admin has 2FA enabled, still require 2FA challenge after setting new password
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
      mustChangePassword: false,
      profileCompleted: user.profileCompleted,
      tenantId: user.tenantProfile?.id ?? null,
      staffId: user.staffProfile?.id ?? null,
    });

    const redirectTo =
      !user.profileCompleted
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
    console.error("[auth/complete-reset]", err);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
