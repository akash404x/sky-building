import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertTenantAccess, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyAndCapturePayment } from "@/services/payment.service";

const schema = z.object({
  paymentId: z.string().min(1),
  gatewayPaymentId: z.string().optional(),
  gatewaySignature: z.string().optional(),
  simulateOutcome: z.enum(["SUCCESS", "FAILED"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification payload" }, { status: 400 });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: parsed.data.paymentId },
      select: { tenantId: true },
    });
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    assertTenantAccess(user, payment.tenantId);

    const result = await verifyAndCapturePayment({
      paymentId: parsed.data.paymentId,
      gatewayPaymentId: parsed.data.gatewayPaymentId,
      gatewaySignature: parsed.data.gatewaySignature,
      simulateOutcome: parsed.data.simulateOutcome,
      actorId: user.id,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Payment verification failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
