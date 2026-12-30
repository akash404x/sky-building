import { prisma } from "@/lib/prisma";
import { nextSequenceCode } from "@/lib/sequence";

export interface DepositSettlementCalculation {
  depositAmountPaise: number;
  pendingRentPaise: number;
  finalElectricityPaise: number;
  damageDeductionsPaise: number;
  totalDeductionsPaise: number;
  refundableBalancePaise: number;
  shortfallPaise: number;
}

export function calculateDepositSettlement(params: {
  depositHeldPaise: number;
  pendingRentPaise: number;
  finalElectricityPaise: number;
  damageDeductionsPaise: number;
}): DepositSettlementCalculation {
  const depositAmountPaise = Math.max(0, Math.trunc(params.depositHeldPaise));
  const pendingRentPaise = Math.max(0, Math.trunc(params.pendingRentPaise));
  const finalElectricityPaise = Math.max(0, Math.trunc(params.finalElectricityPaise));
  const damageDeductionsPaise = Math.max(0, Math.trunc(params.damageDeductionsPaise));

  const totalDeductionsPaise =
    pendingRentPaise + finalElectricityPaise + damageDeductionsPaise;
  const refundableBalancePaise = Math.max(0, depositAmountPaise - totalDeductionsPaise);
  const shortfallPaise = Math.max(0, totalDeductionsPaise - depositAmountPaise);

  return {
    depositAmountPaise,
    pendingRentPaise,
    finalElectricityPaise,
    damageDeductionsPaise,
    totalDeductionsPaise,
    refundableBalancePaise,
    shortfallPaise,
  };
}

export async function settleSecurityDeposit(params: {
  depositId: string;
  pendingRentPaise: number;
  finalElectricityPaise: number;
  damageDeductionsPaise: number;
  damageNotes?: string;
  actorId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const deposit = await tx.securityDeposit.findUnique({
      where: { id: params.depositId },
    });
    if (!deposit) throw new Error("Security deposit not found");

    const calc = calculateDepositSettlement({
      depositHeldPaise: deposit.heldAmountPaise,
      pendingRentPaise: params.pendingRentPaise,
      finalElectricityPaise: params.finalElectricityPaise,
      damageDeductionsPaise: params.damageDeductionsPaise,
    });

    if (calc.totalDeductionsPaise > 0) {
      await tx.depositTransaction.create({
        data: {
          depositId: deposit.id,
          type: "DEDUCTION",
          amountPaise: Math.min(deposit.heldAmountPaise, calc.totalDeductionsPaise),
          description: `Settlement deductions (Rent: ₹${(
            calc.pendingRentPaise / 100
          ).toFixed(0)}, Electricity: ₹${(
            calc.finalElectricityPaise / 100
          ).toFixed(0)}, Damages: ₹${(calc.damageDeductionsPaise / 100).toFixed(0)}) ${
            params.damageNotes ?? ""
          }`.trim(),
          approvedById: params.actorId,
        },
      });
    }

    if (calc.refundableBalancePaise > 0) {
      await tx.depositTransaction.create({
        data: {
          depositId: deposit.id,
          type: "REFUND",
          amountPaise: calc.refundableBalancePaise,
          description: "Final security deposit refund on move-out settlement",
          approvedById: params.actorId,
        },
      });

      const ledgerCode = await nextSequenceCode(tx, "SB-LED");
      await tx.financialLedger.create({
        data: {
          entryCode: ledgerCode,
          tenantId: deposit.tenantId,
          depositId: deposit.id,
          entryType: "DEPOSIT_REFUND",
          amountPaise: calc.refundableBalancePaise,
          direction: "DEBIT",
          actorId: params.actorId,
          referenceId: deposit.depositCode,
          reason: "Security deposit refund",
        },
      });
    }

    const updated = await tx.securityDeposit.update({
      where: { id: deposit.id },
      data: {
        deductedAmountPaise: deposit.deductedAmountPaise + Math.min(deposit.heldAmountPaise, calc.totalDeductionsPaise),
        refundedAmountPaise: deposit.refundedAmountPaise + calc.refundableBalancePaise,
        heldAmountPaise: 0,
        status: calc.refundableBalancePaise > 0 ? "REFUNDED" : "FORFEITED",
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: params.actorId,
        action: "DEPOSIT_SETTLED",
        entityType: "SecurityDeposit",
        entityId: deposit.id,
        newValue: calc as unknown as object,
      },
    });

    return { deposit: updated, settlement: calc };
  });
}
