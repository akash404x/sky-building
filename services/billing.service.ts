import { prisma } from "@/lib/prisma";
import {
  calculateBillTotals,
  calculateElectricityCharge,
} from "@/lib/money";
import { getCurrentYearIST, nextSequenceCode } from "@/lib/sequence";

export async function recordMeterReading(params: {
  meterId: string;
  billingPeriod: string;
  currentReading: number;
  enteredById: string;
  autoApprove?: boolean;
  photoUrl?: string | null;
  correctionReason?: string | null;
  allowReplacement?: boolean;
}) {
  const meter = await prisma.meter.findUnique({
    where: { id: params.meterId },
    include: { room: true },
  });
  if (!meter) {
    throw new Error("Meter not found");
  }

  const existing = await prisma.meterReading.findUnique({
    where: {
      meterId_billingPeriod: {
        meterId: params.meterId,
        billingPeriod: params.billingPeriod,
      },
    },
  });
  if (existing) {
    throw new Error(
      `Reading for meter ${meter.meterNumber} in ${params.billingPeriod} already exists`
    );
  }

  const previousReading = meter.currentReading;
  const rateSnapshotPaise = meter.room?.electricityRatePaise ?? meter.ratePaise;

  const calc = calculateElectricityCharge({
    previousReading,
    currentReading: params.currentReading,
    ratePaise: rateSnapshotPaise,
    allowReplacement: params.allowReplacement,
  });

  return prisma.$transaction(async (tx) => {
    const readingCode = await nextSequenceCode(tx, "SB-RD");
    const reading = await tx.meterReading.create({
      data: {
        readingCode,
        meterId: meter.id,
        billingPeriod: params.billingPeriod,
        previousReading,
        currentReading: params.currentReading,
        consumedUnits: calc.consumedUnits,
        rateSnapshotPaise,
        amountPaise: calc.amountPaise,
        photoUrl: params.photoUrl ?? null,
        enteredById: params.enteredById,
        approvedById: params.autoApprove ? params.enteredById : null,
        approvalStatus: params.autoApprove ? "APPROVED" : "PENDING",
        correctionReason: params.correctionReason ?? null,
        isHighUsageWarning: calc.isHighUsageWarning,
      },
    });

    await tx.meter.update({
      where: { id: meter.id },
      data: { currentReading: params.currentReading },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.enteredById,
        action: "METER_READING_RECORDED",
        entityType: "MeterReading",
        entityId: reading.id,
        newValue: {
          meterNumber: meter.meterNumber,
          billingPeriod: params.billingPeriod,
          previousReading,
          currentReading: params.currentReading,
          consumedUnits: calc.consumedUnits,
          amountPaise: calc.amountPaise,
        },
        reason: params.correctionReason ?? undefined,
      },
    });

    return reading;
  });
}

export async function generateMonthlyBills(params: {
  buildingId: string;
  billingPeriod: string;
  actorId: string;
}) {
  const { buildingId, billingPeriod, actorId } = params;
  const [yearStr, monthStr] = billingPeriod.split("-");
  const year = Number(yearStr) || getCurrentYearIST();
  const month = Number(monthStr) || 1;

  return prisma.$transaction(async (tx) => {
    const existingCycle = await tx.billingCycle.findUnique({
      where: {
        buildingId_billingPeriod: {
          buildingId,
          billingPeriod,
        },
      },
    });

    if (existingCycle && existingCycle.status === "PUBLISHED") {
      throw new Error(
        `Billing cycle for ${billingPeriod} is already published`
      );
    }

    const cycle =
      existingCycle ??
      (await tx.billingCycle.create({
        data: {
          buildingId,
          billingPeriod,
          status: "DRAFT",
          generatedById: actorId,
        },
      }));

    const activeTenancies = await tx.tenancy.findMany({
      where: {
        buildingId,
        status: { in: ["ACTIVE", "NOTICE_PERIOD"] },
      },
      include: {
        tenant: true,
        room: {
          include: {
            meters: {
              where: { status: "ACTIVE" },
            },
          },
        },
      },
    });

    const createdBills = [];
    let skippedCount = 0;

    for (const tenancy of activeTenancies) {
      const existingBill = await tx.bill.findUnique({
        where: {
          tenancyId_billingPeriod: {
            tenancyId: tenancy.id,
            billingPeriod,
          },
        },
      });
      if (existingBill) {
        skippedCount += 1;
        continue;
      }

      // Sum approved electricity readings for this room in this billingPeriod
      const meterIds = tenancy.room.meters.map((m) => m.id);
      const approvedReadings = meterIds.length
        ? await tx.meterReading.findMany({
            where: {
              meterId: { in: meterIds },
              billingPeriod,
              approvalStatus: "APPROVED",
            },
          })
        : [];

      const electricityChargesPaise = approvedReadings.reduce(
        (sum, r) => sum + r.amountPaise,
        0
      );

      // Each bill's totalPayablePaise already carries forward prior unpaid balances,
      // so the authoritative previous outstanding is the balance of the latest prior bill.
      const latestPriorBill = await tx.bill.findFirst({
        where: {
          tenancyId: tenancy.id,
          status: { not: "CANCELLED" },
          billingPeriod: { not: billingPeriod },
        },
        orderBy: { createdAt: "desc" },
        select: { balancePaise: true },
      });

      const previousOutstandingPaise = Math.max(0, latestPriorBill?.balancePaise ?? 0);

      const totals = calculateBillTotals({
        fixedRentPaise: tenancy.monthlyRentPaise,
        electricityChargesPaise,
        previousOutstandingPaise,
      });

      const dueDate = new Date(Date.UTC(year, month - 1, tenancy.dueDayOfMonth, 12, 0, 0));
      const billCode = await nextSequenceCode(tx, `SB-BILL-${year}`);

      const bill = await tx.bill.create({
        data: {
          billCode,
          billingCycleId: cycle.id,
          tenancyId: tenancy.id,
          tenantId: tenancy.tenantId,
          roomId: tenancy.roomId,
          buildingId,
          billingPeriod,
          fixedRentPaise: tenancy.monthlyRentPaise,
          electricityChargesPaise,
          otherChargesPaise: 0,
          discountPaise: 0,
          previousOutstandingPaise,
          lateFeePaise: 0,
          currentBillPaise: totals.currentBillPaise,
          totalPayablePaise: totals.totalPayablePaise,
          paidAmountPaise: 0,
          balancePaise: totals.totalPayablePaise,
          dueDate,
          status: "DRAFT",
          items: {
            create: [
              {
                itemType: "RENT",
                description: `Monthly Room Rent (${tenancy.room.roomNumber}) - ${billingPeriod}`,
                quantity: 1,
                unitPricePaise: tenancy.monthlyRentPaise,
                amountPaise: tenancy.monthlyRentPaise,
              },
              ...approvedReadings.map((r) => ({
                itemType: "ELECTRICITY" as const,
                description: `Electricity (${r.consumedUnits} units @ ₹${(
                  r.rateSnapshotPaise / 100
                ).toFixed(2)}/unit)`,
                quantity: r.consumedUnits,
                unitPricePaise: r.rateSnapshotPaise,
                amountPaise: r.amountPaise,
                meterReadingId: r.id,
              })),
            ],
          },
        },
      });

      createdBills.push(bill);
    }

    await tx.auditLog.create({
      data: {
        actorId,
        action: "MONTHLY_BILLS_GENERATED",
        entityType: "BillingCycle",
        entityId: cycle.id,
        newValue: {
          billingPeriod,
          createdCount: createdBills.length,
          skippedCount,
        },
      },
    });

    return { cycle, createdBills, skippedCount };
  });
}

export async function publishBillingCycle(params: {
  billingCycleId: string;
  actorId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const cycle = await tx.billingCycle.findUnique({
      where: { id: params.billingCycleId },
      include: {
        bills: {
          where: { status: "DRAFT" },
          include: { tenant: true, room: true },
        },
      },
    });

    if (!cycle) {
      throw new Error("Billing cycle not found");
    }

    const now = new Date();
    for (const bill of cycle.bills) {
      const nextStatus = bill.balancePaise === 0 ? "PAID" : "UNPAID";
      await tx.bill.update({
        where: { id: bill.id },
        data: {
          status: nextStatus,
          publishedAt: now,
        },
      });

      const rentLedgerCode = await nextSequenceCode(tx, "SB-LED");
      await tx.financialLedger.create({
        data: {
          entryCode: rentLedgerCode,
          buildingId: bill.buildingId,
          tenantId: bill.tenantId,
          billId: bill.id,
          entryType: "RENT_BILLED",
          amountPaise: bill.fixedRentPaise,
          direction: "DEBIT",
          actorId: params.actorId,
          referenceId: bill.billCode,
          reason: `Rent billed for ${bill.billingPeriod}`,
        },
      });

      if (bill.electricityChargesPaise > 0) {
        const elecLedgerCode = await nextSequenceCode(tx, "SB-LED");
        await tx.financialLedger.create({
          data: {
            entryCode: elecLedgerCode,
            buildingId: bill.buildingId,
            tenantId: bill.tenantId,
            billId: bill.id,
            entryType: "ELECTRICITY_BILLED",
            amountPaise: bill.electricityChargesPaise,
            direction: "DEBIT",
            actorId: params.actorId,
            referenceId: bill.billCode,
            reason: `Electricity billed for ${bill.billingPeriod}`,
          },
        });
      }

      if (bill.tenant.userId) {
        await tx.notification.create({
          data: {
            userId: bill.tenant.userId,
            type: "NEW_BILL",
            title: `New Bill Published (${bill.billingPeriod})`,
            body: `Your bill ${bill.billCode} for Room ${bill.room.roomNumber} is ready. Total payable: ₹${(
              bill.totalPayablePaise / 100
            ).toLocaleString("en-IN")}.`,
            linkUrl: "/tenant/current-bill",
          },
        });
      }
    }

    const updatedCycle = await tx.billingCycle.update({
      where: { id: cycle.id },
      data: { status: "PUBLISHED", publishedAt: now },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: "BILLING_CYCLE_PUBLISHED",
        entityType: "BillingCycle",
        entityId: cycle.id,
        newValue: {
          billingPeriod: cycle.billingPeriod,
          publishedBills: cycle.bills.length,
        },
      },
    });

    return updatedCycle;
  });
}

export async function markOverdueBills(): Promise<number> {
  const now = new Date();
  const result = await prisma.bill.updateMany({
    where: {
      status: { in: ["UNPAID", "PARTIALLY_PAID", "PUBLISHED"] },
      dueDate: { lt: now },
      balancePaise: { gt: 0 },
    },
    data: {
      status: "OVERDUE",
    },
  });
  return result.count;
}
