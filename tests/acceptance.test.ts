import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execSync } from "node:child_process";
import { prisma } from "@/lib/prisma";
import { createPaymentOrder, verifyAndCapturePayment } from "@/services/payment.service";
import { generateMonthlyBills } from "@/services/billing.service";

describe("Acceptance Scenario: Demo Tenant A (Room F01)", () => {
  beforeAll(() => {
    // Ensure deterministic seeded state before acceptance test
    execSync("npx tsx prisma/seed.ts", { stdio: "pipe" });
  });

  afterAll(async () => {
    // Restore clean seeded state after test mutations
    execSync("npx tsx prisma/seed.ts", { stdio: "pipe" });
    await prisma.$disconnect();
  });

  it("completes partial ₹2,000 + final ₹2,680 payment with receipts and zero duplicate bills", async () => {
    const tenantA = await prisma.tenant.findFirst({
      where: { email: "tenant.a@skybuilding.local" },
      include: {
        bills: {
          where: { status: "UNPAID" },
          orderBy: { createdAt: "desc" },
        },
        tenancies: true,
      },
    });

    expect(tenantA).toBeTruthy();
    const currentBill = tenantA!.bills[0];
    expect(currentBill).toBeTruthy();
    expect(currentBill.fixedRentPaise).toBe(400000); // ₹4,000
    expect(currentBill.electricityChargesPaise).toBe(48000); // ₹480
    expect(currentBill.previousOutstandingPaise).toBe(20000); // ₹200
    expect(currentBill.totalPayablePaise).toBe(468000); // ₹4,680
    expect(currentBill.balancePaise).toBe(468000);

    // 1. Partial payment ₹2,000 (200000 paise)
    const order1 = await createPaymentOrder({
      tenantId: tenantA!.id,
      billId: currentBill.id,
      amountPaise: 200000,
      idempotencyKey: "acc_partial_2000",
      actorId: tenantA!.userId!,
    });
    const res1 = await verifyAndCapturePayment({
      paymentId: order1.payment.id,
      simulateOutcome: "SUCCESS",
      actorId: tenantA!.userId!,
    });
    expect(res1.receipt?.receiptCode).toMatch(/^SB-RCP-\d{4}-\d{5}$/);

    const afterPartial = await prisma.bill.findUnique({ where: { id: currentBill.id } });
    expect(afterPartial?.paidAmountPaise).toBe(200000);
    expect(afterPartial?.balancePaise).toBe(268000); // ₹2,680 remaining
    expect(afterPartial?.status).toBe("PARTIALLY_PAID");

    // 2. Final payment ₹2,680 (268000 paise)
    const order2 = await createPaymentOrder({
      tenantId: tenantA!.id,
      billId: currentBill.id,
      amountPaise: 268000,
      idempotencyKey: "acc_final_2680",
      actorId: tenantA!.userId!,
    });
    const res2 = await verifyAndCapturePayment({
      paymentId: order2.payment.id,
      simulateOutcome: "SUCCESS",
      actorId: tenantA!.userId!,
    });
    expect(res2.receipt?.receiptCode).toMatch(/^SB-RCP-\d{4}-\d{5}$/);

    const afterFinal = await prisma.bill.findUnique({ where: { id: currentBill.id } });
    expect(afterFinal?.paidAmountPaise).toBe(468000);
    expect(afterFinal?.balancePaise).toBe(0);
    expect(afterFinal?.status).toBe("PAID");

    // 3. Duplicate monthly bill prevention
    await expect(
      generateMonthlyBills({
        buildingId: currentBill.buildingId,
        billingPeriod: currentBill.billingPeriod,
        actorId: tenantA!.userId!,
      })
    ).rejects.toThrow(/already published/i);
  });
});
