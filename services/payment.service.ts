import crypto from "node:crypto";
import Razorpay from "razorpay";
import { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getEnv, isSimulatorAllowed } from "@/lib/env";
import { applyPaymentToBalance } from "@/lib/money";
import { getCurrentYearIST, nextSequenceCode } from "@/lib/sequence";
import { sendReceiptEmail } from "@/services/email.service";

function getRazorpayClient() {
  const env = getEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay credentials are not configured");
  }
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

export async function createPaymentOrder(params: {
  tenantId: string;
  billId: string;
  amountPaise: number;
  idempotencyKey?: string;
  actorId: string;
}) {
  const env = getEnv();
  if (params.amountPaise <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }

  if (params.idempotencyKey) {
    const existing = await prisma.payment.findUnique({
      where: { idempotencyKey: params.idempotencyKey },
    });
    if (existing) {
      return {
        payment: existing,
        provider: existing.isDemo ? "simulator" : "razorpay",
        gatewayOrderId: existing.gatewayOrderId,
        keyId: env.RAZORPAY_KEY_ID || null,
      };
    }
  }

  const bill = await prisma.bill.findUnique({
    where: { id: params.billId },
    include: { tenant: true },
  });
  if (!bill || bill.tenantId !== params.tenantId) {
    throw new Error("Bill not found for this tenant");
  }
  if (bill.balancePaise <= 0) {
    throw new Error("This bill is already settled");
  }
  if (params.amountPaise > bill.balancePaise) {
    throw new Error("Payment amount cannot exceed remaining balance");
  }

  const useSimulator = env.PAYMENT_PROVIDER === "simulator";
  if (useSimulator && !isSimulatorAllowed()) {
    throw new Error("Demo payment simulator is disabled in production");
  }

  let gatewayOrderId: string;
  if (useSimulator) {
    gatewayOrderId = `sim_order_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  } else {
    const rzp = getRazorpayClient();
    const order = await rzp.orders.create({
      amount: params.amountPaise,
      currency: "INR",
      receipt: bill.billCode,
      notes: {
        billId: bill.id,
        tenantId: bill.tenantId,
      },
    });
    gatewayOrderId = order.id;
  }

  const payment = await prisma.$transaction(async (tx) => {
    const paymentCode = await nextSequenceCode(tx, "SB-PAY");
    return tx.payment.create({
      data: {
        paymentCode,
        tenantId: bill.tenantId,
        tenancyId: bill.tenancyId,
        billId: bill.id,
        amountPaise: params.amountPaise,
        method: useSimulator ? "SIMULATOR" : "RAZORPAY",
        status: "PENDING",
        gatewayOrderId,
        idempotencyKey: params.idempotencyKey ?? null,
        recordedById: params.actorId,
        isDemo: useSimulator,
      },
    });
  });

  return {
    payment,
    provider: useSimulator ? "simulator" : "razorpay",
    gatewayOrderId,
    keyId: useSimulator ? "DEMO_SIMULATOR" : env.RAZORPAY_KEY_ID,
  };
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean {
  const secret = getEnv().RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export async function verifyAndCapturePayment(params: {
  paymentId: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
  simulateOutcome?: "SUCCESS" | "FAILED";
  actorId: string;
}) {
  const existing = await prisma.payment.findUnique({
    where: { id: params.paymentId },
    include: { receipt: true, bill: true, tenant: true },
  });
  if (!existing) {
    throw new Error("Payment record not found");
  }
  if (existing.status === "CAPTURED" && existing.receipt) {
    return { payment: existing, receipt: existing.receipt };
  }

  if (existing.isDemo) {
    if (!isSimulatorAllowed()) {
      throw new Error("Demo payment simulator is disabled in production");
    }
    if (params.simulateOutcome === "FAILED") {
      const failed = await prisma.payment.update({
        where: { id: existing.id },
        data: { status: "FAILED", notes: "Simulated payment failure (DEMO ONLY)" },
      });
      return { payment: failed, receipt: null };
    }
  } else {
    if (!existing.gatewayOrderId || !params.gatewayPaymentId || !params.gatewaySignature) {
      throw new Error("Missing gateway verification parameters");
    }
    const valid = verifyRazorpaySignature(
      existing.gatewayOrderId,
      params.gatewayPaymentId,
      params.gatewaySignature
    );
    if (!valid) {
      await prisma.payment.update({
        where: { id: existing.id },
        data: { status: "FAILED", notes: "Signature verification failed" },
      });
      throw new Error("Invalid payment signature");
    }
  }

  return settleCapturedPayment({
    paymentId: existing.id,
    gatewayPaymentId:
      params.gatewayPaymentId ??
      `sim_pay_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`,
    gatewaySignature: params.gatewaySignature ?? "DEMO_VERIFIED",
    actorId: params.actorId,
  });
}

export async function settleCapturedPayment(params: {
  paymentId: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
  actorId: string;
}) {
  const year = getCurrentYearIST();

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: params.paymentId },
      include: { bill: true, tenant: true, receipt: true },
    });
    if (!payment) throw new Error("Payment not found");
    if (payment.status === "CAPTURED" && payment.receipt) {
      return { payment, receipt: payment.receipt, alreadySettled: true };
    }

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "CAPTURED",
        allocatedAmountPaise: payment.amountPaise,
        gatewayPaymentId: params.gatewayPaymentId ?? payment.gatewayPaymentId,
        gatewaySignature: params.gatewaySignature ?? payment.gatewaySignature,
        verifiedById: params.actorId,
      },
    });

    const receiptCode = await nextSequenceCode(tx, `SB-RCP-${year}`);

    if (payment.bill) {
      const allocationResult = applyPaymentToBalance(
        payment.bill.totalPayablePaise,
        payment.bill.paidAmountPaise,
        payment.amountPaise
      );

      await tx.paymentAllocation.create({
        data: {
          paymentId: payment.id,
          billId: payment.bill.id,
          amountPaise: payment.amountPaise,
        },
      });

      // Cascade payment FIFO (oldest-first) to any prior unpaid bills for the same
      // tenancy whose balances were carried forward into this bill's previousOutstandingPaise.
      const clearedPriorPeriods: string[] = [];
      if (payment.bill.previousOutstandingPaise > 0) {
        const priorUnpaidBills = await tx.bill.findMany({
          where: {
            tenancyId: payment.bill.tenancyId,
            id: { not: payment.bill.id },
            createdAt: { lt: payment.bill.createdAt },
            status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE", "PUBLISHED"] },
            balancePaise: { gt: 0 },
          },
          orderBy: { createdAt: "asc" },
        });

        let remainingToCascade = payment.amountPaise;
        for (const priorBill of priorUnpaidBills) {
          if (remainingToCascade <= 0) break;
          const applyPaise = Math.min(remainingToCascade, priorBill.balancePaise);
          const priorResult = applyPaymentToBalance(
            priorBill.totalPayablePaise,
            priorBill.paidAmountPaise,
            applyPaise
          );

          const settlementNote =
            priorResult.status === "PAID"
              ? `Paid with ${payment.bill.billingPeriod} (${receiptCode})`
              : `Partially paid with ${payment.bill.billingPeriod} (${receiptCode})`;
          const nextPriorNotes = priorBill.notes
            ? `${priorBill.notes}; ${settlementNote}`
            : settlementNote;

          await tx.bill.update({
            where: { id: priorBill.id },
            data: {
              paidAmountPaise: priorResult.newPaidPaise,
              balancePaise: priorResult.remainingBalancePaise,
              status: priorResult.status,
              notes: nextPriorNotes,
            },
          });

          clearedPriorPeriods.push(priorBill.billingPeriod);
          remainingToCascade -= applyPaise;
        }
      }

      const currentBillNote =
        clearedPriorPeriods.length > 0
          ? `Includes prior month(s): ${clearedPriorPeriods.join(", ")}`
          : null;
      const nextCurrentNotes = currentBillNote
        ? payment.bill.notes
          ? `${payment.bill.notes}; ${currentBillNote}`
          : currentBillNote
        : payment.bill.notes;

      await tx.bill.update({
        where: { id: payment.bill.id },
        data: {
          paidAmountPaise: allocationResult.newPaidPaise,
          balancePaise: allocationResult.remainingBalancePaise,
          status: allocationResult.status,
          notes: nextCurrentNotes,
        },
      });
    }

    const receipt = await tx.receipt.create({
      data: {
        receiptCode,
        paymentId: payment.id,
        tenantId: payment.tenantId,
        billId: payment.billId,
        verificationToken: crypto.randomBytes(16).toString("hex"),
        amountPaise: payment.amountPaise,
      },
    });

    const ledgerCode = await nextSequenceCode(tx, "SB-LED");
    await tx.financialLedger.create({
      data: {
        entryCode: ledgerCode,
        buildingId: payment.bill?.buildingId ?? null,
        tenantId: payment.tenantId,
        billId: payment.billId,
        paymentId: payment.id,
        entryType: "PAYMENT_RECEIVED",
        amountPaise: payment.amountPaise,
        direction: "CREDIT",
        actorId: params.actorId,
        referenceId: receiptCode,
        reason: `Payment captured via ${payment.method}`,
      },
    });

    if (payment.tenant.userId) {
      await tx.notification.create({
        data: {
          userId: payment.tenant.userId,
          type: "PAYMENT_SUCCESS",
          title: `Payment Verified & Receipt Ready (${receiptCode})`,
          body: `Your payment of ₹${(payment.amountPaise / 100).toLocaleString(
            "en-IN"
          )} has been verified. Receipt ${receiptCode} has been generated and emailed.`,
          linkUrl: "/tenant/receipts",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: "PAYMENT_CAPTURED",
        entityType: "Payment",
        entityId: payment.id,
        newValue: {
          paymentCode: payment.paymentCode,
          receiptCode,
          amountPaise: payment.amountPaise,
          method: payment.method,
        },
      },
    });

    return { payment: updatedPayment, receipt, alreadySettled: false };
  });

  if (!result.alreadySettled && result.receipt) {
    try {
      await sendReceiptEmail(result.receipt.id);
    } catch (err) {
      console.error("[payment] Receipt created, but email delivery failed:", err);
    }
  }

  return { payment: result.payment, receipt: result.receipt };
}

export async function rejectPendingPayment(params: {
  paymentId: string;
  reason: string;
  actorId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: params.paymentId },
      include: { tenant: true },
    });
    if (!payment) throw new Error("Payment not found");
    if (payment.status !== "PENDING") {
      throw new Error("Only pending payments can be rejected");
    }

    const updated = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        verifiedById: params.actorId,
        notes: params.reason || "Rejected by admin during verification",
      },
    });

    if (payment.tenant.userId) {
      await tx.notification.create({
        data: {
          userId: payment.tenant.userId,
          type: "PAYMENT_FAILURE",
          title: `Payment Proof Rejected (${payment.paymentCode})`,
          body: `Reason: ${params.reason || "Verification failed"}. Please re-upload a valid payment screenshot.`,
          linkUrl: "/tenant/current-bill",
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: "PAYMENT_REJECTED",
        entityType: "Payment",
        entityId: payment.id,
        reason: params.reason,
      },
    });

    return updated;
  });
}

export async function recordManualPayment(params: {
  tenantId: string;
  billId: string;
  amountPaise: number;
  method: Exclude<PaymentMethod, "RAZORPAY" | "SIMULATOR">;
  paymentDate?: Date;
  referenceNumber?: string;
  notes?: string;
  actorId: string;
}) {
  if (params.amountPaise <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }

  const bill = await prisma.bill.findUnique({
    where: { id: params.billId },
  });
  if (!bill || bill.tenantId !== params.tenantId) {
    throw new Error("Bill not found for this tenant");
  }
  if (params.amountPaise > bill.balancePaise) {
    throw new Error("Payment amount cannot exceed remaining bill balance");
  }

  const created = await prisma.$transaction(async (tx) => {
    const paymentCode = await nextSequenceCode(tx, "SB-PAY");
    return tx.payment.create({
      data: {
        paymentCode,
        tenantId: bill.tenantId,
        tenancyId: bill.tenancyId,
        billId: bill.id,
        amountPaise: params.amountPaise,
        paymentDate: params.paymentDate ?? new Date(),
        method: params.method,
        status: "PENDING",
        referenceNumber: params.referenceNumber ?? null,
        notes: params.notes ?? "",
        recordedById: params.actorId,
        isDemo: false,
      },
    });
  });

  return settleCapturedPayment({
    paymentId: created.id,
    actorId: params.actorId,
  });
}

export async function processRazorpayWebhook(
  rawBody: string,
  signature: string
): Promise<{ handled: boolean; duplicate: boolean }> {
  const secret = getEnv().RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("RAZORPAY_WEBHOOK_SECRET is not configured");
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
    throw new Error("Invalid webhook signature");
  }

  const payload = JSON.parse(rawBody) as {
    event: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
        };
      };
    };
  };

  const gatewayPaymentId = payload.payload?.payment?.entity?.id;
  const gatewayOrderId = payload.payload?.payment?.entity?.order_id;
  const eventId = `${payload.event}:${gatewayPaymentId ?? gatewayOrderId ?? crypto.createHash("sha256").update(rawBody).digest("hex")}`;

  const existingEvent = await prisma.gatewayEvent.findUnique({
    where: { eventId },
  });
  if (existingEvent) {
    return { handled: true, duplicate: true };
  }

  await prisma.gatewayEvent.create({
    data: {
      provider: "razorpay",
      eventId,
      eventType: payload.event,
      payload: payload as object,
      status: "PROCESSED",
      processedAt: new Date(),
    },
  });

  if (payload.event === "payment.captured" && gatewayOrderId) {
    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId },
    });
    if (payment && payment.status !== "CAPTURED") {
      await settleCapturedPayment({
        paymentId: payment.id,
        gatewayPaymentId,
        actorId: payment.recordedById ?? "SYSTEM_WEBHOOK",
      });
    }
  }

  return { handled: true, duplicate: false };
}
