import { describe, expect, it } from "vitest";
import {
  applyPaymentToBalance,
  calculateBillTotals,
  calculateElectricityCharge,
  formatINR,
  rupeesToPaise,
} from "@/lib/money";
import { calculateDepositSettlement } from "@/services/deposit.service";

describe("Monetary & Financial Calculations", () => {
  it("converts rupees to exact integer paise without floating point drift", () => {
    expect(rupeesToPaise(4000)).toBe(400000);
    expect(rupeesToPaise("19.99")).toBe(1999);
    expect(formatINR(468000)).toBe("₹4,680");
  });

  it("calculates Demo Tenant A electricity charges accurately (1250 -> 1310 @ ₹8/unit)", () => {
    const res = calculateElectricityCharge({
      previousReading: 1250,
      currentReading: 1310,
      ratePaise: 800,
    });
    expect(res.consumedUnits).toBe(60);
    expect(res.amountPaise).toBe(48000); // ₹480
    expect(res.isHighUsageWarning).toBe(false);
  });

  it("rejects negative electricity reading when replacement is not authorized", () => {
    expect(() =>
      calculateElectricityCharge({
        previousReading: 1310,
        currentReading: 1200,
        ratePaise: 800,
      })
    ).toThrow(/cannot be lower/i);
  });

  it("flags unusually high electricity consumption (>500 units)", () => {
    const res = calculateElectricityCharge({
      previousReading: 1000,
      currentReading: 1650,
      ratePaise: 800,
    });
    expect(res.consumedUnits).toBe(650);
    expect(res.isHighUsageWarning).toBe(true);
  });

  it("calculates Demo Tenant A total payable and partial/final payments", () => {
    const totals = calculateBillTotals({
      fixedRentPaise: 400000, // ₹4,000
      electricityChargesPaise: 48000, // ₹480
      previousOutstandingPaise: 20000, // ₹200
    });
    expect(totals.currentBillPaise).toBe(448000); // ₹4,480
    expect(totals.totalPayablePaise).toBe(468000); // ₹4,680

    // Partial payment of ₹2,000
    const partial = applyPaymentToBalance(totals.totalPayablePaise, 0, 200000);
    expect(partial.newPaidPaise).toBe(200000);
    expect(partial.remainingBalancePaise).toBe(268000); // ₹2,680
    expect(partial.status).toBe("PARTIALLY_PAID");

    // Final payment of ₹2,680
    const final = applyPaymentToBalance(
      totals.totalPayablePaise,
      partial.newPaidPaise,
      268000
    );
    expect(final.newPaidPaise).toBe(468000);
    expect(final.remainingBalancePaise).toBe(0);
    expect(final.status).toBe("PAID");
  });

  it("calculates security deposit settlement with itemized deductions", () => {
    const settlement = calculateDepositSettlement({
      depositHeldPaise: 800000, // ₹8,000
      pendingRentPaise: 200000, // ₹2,000
      finalElectricityPaise: 48000, // ₹480
      damageDeductionsPaise: 52000, // ₹520
    });
    expect(settlement.totalDeductionsPaise).toBe(300000); // ₹3,000
    expect(settlement.refundableBalancePaise).toBe(500000); // ₹5,000
    expect(settlement.shortfallPaise).toBe(0);
  });
});
