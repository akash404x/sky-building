import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  newPassword: z.string().min(8, "Password must be at least 8 characters").optional(),
  fullName: z.string().min(2).max(100).optional(),
  mobile: z.string().min(8).max(20).optional(),
  permanentAddress: z.string().min(4).max(300).optional(),
  notificationEmail: z.string().email("Enter a valid email address").optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuth();
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.id },
      include: { tenantProfile: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const data = parsed.data;
    if (dbUser.mustChangePassword && !data.newPassword) {
      return NextResponse.json(
        { error: "Please set a new password to continue" },
        { status: 400 }
      );
    }

    const isTenant = dbUser.role === "TENANT";
    if (isTenant && !dbUser.profileCompleted) {
      if (!data.fullName || !data.mobile || !data.permanentAddress || !data.notificationEmail) {
        return NextResponse.json(
          { error: "Please fill in your name, mobile, address, and email" },
          { status: 400 }
        );
      }
    }

    const passwordHash = data.newPassword
      ? await hashPassword(data.newPassword)
      : dbUser.passwordHash;

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: dbUser.id },
        data: {
          passwordHash,
          mustChangePassword: false,
          profileCompleted: true,
          fullName: data.fullName?.trim() || dbUser.fullName,
          mobile: data.mobile?.trim() || dbUser.mobile,
        },
      });

      if (dbUser.tenantProfile) {
        await tx.tenant.update({
          where: { id: dbUser.tenantProfile.id },
          data: {
            fullName: data.fullName?.trim() || dbUser.tenantProfile.fullName,
            mobile: data.mobile?.trim() || dbUser.tenantProfile.mobile,
            permanentAddress:
              data.permanentAddress?.trim() || dbUser.tenantProfile.permanentAddress,
            email:
              data.notificationEmail?.toLowerCase().trim() ||
              dbUser.tenantProfile.email,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: dbUser.id,
          actorRole: dbUser.role,
          action: "USER_ONBOARDING_COMPLETED",
          entityType: "User",
          entityId: dbUser.id,
        },
      });
    });

    const redirectTo =
      dbUser.role === "SUPER_ADMIN" || dbUser.role === "ADMIN"
        ? "/admin/dashboard"
        : dbUser.role === "STAFF"
        ? "/staff/dashboard"
        : "/tenant/dashboard";

    return NextResponse.json({ ok: true, redirectTo });
  } catch (err) {
    console.error("[api/onboarding]", err);
    return NextResponse.json({ error: "Failed to complete onboarding" }, { status: 500 });
  }
}
