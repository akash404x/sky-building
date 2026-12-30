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

  const result = await prisma.$transaction(
    async (tx) => {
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

      return reading;
    },
    { maxWait: 10000, timeout: 30000 }
  );

  void prisma.auditLog
    .create({
      data: {
        actorId: params.enteredById,
        action: "METER_READING_RECORDED",
        entityType: "MeterReading",
        entityId: result.id,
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
    })
    .catch((err) => console.error("[audit] meter reading:", err));

  return result;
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

  // Run initial lookups in parallel (avoids 5s interactive transaction timeout on Vercel).
  const [existingCycle, activeTenancies] = await Promise.all([
    prisma.billingCycle.findUnique({
      where: {
        buildingId_billingPeriod: {
          buildingId,
          billingPeriod,
        },
      },
    }),
    prisma.tenancy.findMany({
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
    }),
  ]);

  if (existingCycle && existingCycle.status === "PUBLISHED") {
    throw new Error(`Billing cycle for ${billingPeriod} is already published`);
  }

  const cycle =
    existingCycle ??
    (await prisma.billingCycle.create({
      data: {
        buildingId,
        billingPeriod,
        status: "DRAFT",
        generatedById: actorId,
      },
    }));

  const createdBills = [];
  let skippedCount = 0;

  for (const tenancy of activeTenancies) {
    const meterIds = tenancy.room.meters.map((m) => m.id);
    const [existingBill, approvedReadings, latestPriorBill] = await Promise.all([
      prisma.bill.findUnique({
        where: {
          tenancyId_billingPeriod: {
            tenancyId: tenancy.id,
            billingPeriod,
          },
        },
        select: { id: true },
      }),
      meterIds.length
        ? prisma.meterReading.findMany({
            where: {
              meterId: { in: meterIds },
              billingPeriod,
              approvalStatus: "APPROVED",
            },
          })
        : Promise.resolve([]),
      prisma.bill.findFirst({
        where: {
          tenancyId: tenancy.id,
          status: { not: "CANCELLED" },
          billingPeriod: { not: billingPeriod },
        },
        orderBy: { createdAt: "desc" },
        select: { balancePaise: true },
      }),
    ]);

    if (existingBill) {
      skippedCount += 1;
      continue;
    }

    const electricityChargesPaise = approvedReadings.reduce(
      (sum, r) => sum + r.amountPaise,
      0
    );
    const previousOutstandingPaise = Math.max(0, latestPriorBill?.balancePaise ?? 0);

    const totals = calculateBillTotals({
      fixedRentPaise: tenancy.monthlyRentPaise,
      electricityChargesPaise,
      previousOutstandingPaise,
    });

    const dueDate = new Date(Date.UTC(year, month - 1, tenancy.dueDayOfMonth, 12, 0, 0));
    const billCode = await nextSequenceCode(prisma, `SB-BILL-${year}`);

    const bill = await prisma.bill.create({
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

  void prisma.auditLog
    .create({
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
    })
    .catch((err) => console.error("[audit] bills generated:", err));

  return { cycle, createdBills, skippedCount };
}

export async function generateMonthlyBillsForAllBuildings(params: {
  billingPeriod: string;
  actorId: string;
}) {
  const buildings = await prisma.building.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { createdAt: "asc" },
  });

  if (buildings.length === 0) {
    throw new Error("No active buildings found.");
  }

  const results = await Promise.allSettled(
    buildings.map(async (b) => {
      const res = await generateMonthlyBills({
        buildingId: b.id,
        billingPeriod: params.billingPeriod,
        actorId: params.actorId,
      });
      return { buildingName: b.name, ...res };
    })
  );

  let totalCreated = 0;
  let totalSkipped = 0;
  const processedBuildings: string[] = [];
  const skippedBuildings: string[] = [];

  results.forEach((r, idx) => {
    const bName = buildings[idx].name;
    if (r.status === "fulfilled") {
      totalCreated += r.value.createdBills.length;
      totalSkipped += r.value.skippedCount;
      processedBuildings.push(bName);
    } else {
      skippedBuildings.push(bName);
    }
  });

  return {
    totalCreated,
    totalSkipped,
    processedBuildings,
    skippedBuildings,
    buildingCount: buildings.length,
  };
}

export async function publishBillingCycle(params: {
  billingCycleId: string;
  actorId: string;
}) {
  return prisma.$transaction(
    async (tx) => {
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

      const missingQrBills = cycle.bills.filter(
        (b) => b.balancePaise > 0 && !b.paymentQrKey
      );
      if (missingQrBills.length > 0) {
        throw new Error(
          `Cannot publish ${cycle.billingPeriod}: ${missingQrBills.length} bill(s) are missing a Payment QR code. Please upload a QR code first.`
        );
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
    },
    { maxWait: 10000, timeout: 30000 }
  );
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
