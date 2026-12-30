import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, assertTenantAccess, requireRoles } from "@/lib/auth";
import { createPaymentOrder } from "@/services/payment.service";

const schema = z.object({
  tenantId: z.string().min(1),
  billId: z.string().min(1),
  amountPaise: z.number().int().positive(),
  idempotencyKey: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "TENANT"]);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payment order request" }, { status: 400 });
    }

    assertTenantAccess(user, parsed.data.tenantId);

    const result = await createPaymentOrder({
      tenantId: parsed.data.tenantId,
      billId: parsed.data.billId,
      amountPaise: parsed.data.amountPaise,
      idempotencyKey: parsed.data.idempotencyKey,
      actorId: user.id,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to create payment order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
