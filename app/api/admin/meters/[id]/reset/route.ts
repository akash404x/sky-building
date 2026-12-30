import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, recordAuditLog, requireRoles, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  password: z.string().min(1, "Admin password is required"),
  reason: z.string().max(300).optional().default(""),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const { id } = await context.params;
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Password is required" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, passwordHash: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const validPassword = await verifyPassword(parsed.data.password, dbUser.passwordHash);
    if (!validPassword) {
      await recordAuditLog({
        actorId: session.id,
        actorRole: session.role,
        action: "METER_RESET_FAILED_AUTH",
        entityType: "Meter",
        entityId: id,
        reason: "Incorrect admin password provided for meter reset",
      });
      return NextResponse.json(
        { error: "Incorrect password. Meter reading was not reset." },
        { status: 401 }
      );
    }

    const meter = await prisma.meter.findUnique({ where: { id } });
    if (!meter) {
      return NextResponse.json({ error: "Meter not found" }, { status: 404 });
    }

    const previousReading = meter.currentReading;

    await prisma.$transaction(async (tx) => {
      await tx.meter.update({
        where: { id: meter.id },
        data: {
          initialReading: 0,
          currentReading: 0,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: session.id,
          actorRole: session.role,
          action: "METER_READING_RESET_TO_ZERO",
          entityType: "Meter",
          entityId: meter.id,
          previousValue: {
            meterNumber: meter.meterNumber,
            currentReading: previousReading,
          },
          newValue: {
            meterNumber: meter.meterNumber,
            currentReading: 0,
          },
          reason: parsed.data.reason || "Admin authorized meter reset to 0",
        },
      });
    });

    return NextResponse.json({ ok: true, meterNumber: meter.meterNumber });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to reset meter" }, { status: 500 });
  }
}
