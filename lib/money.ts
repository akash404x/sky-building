/**
 * Exact integer monetary utilities using paise (1 INR = 100 paise).
 * Never use floating-point arithmetic for stored financial records.
 */

export function rupeesToPaise(rupees: number | string): number {
  const num = typeof rupees === "string" ? Number(rupees.trim()) : rupees;
  if (!Number.isFinite(num)) {
    throw new Error("Invalid monetary amount");
  }
  return Math.round(num * 100);
}

export function paiseToRupees(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatINR(paise: number, showDecimals = false): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : paise % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export interface ElectricityCalculationInput {
  previousReading: number;
  currentReading: number;
  ratePaise: number;
  allowReplacement?: boolean;
}

export interface ElectricityCalculationResult {
  consumedUnits: number;
  amountPaise: number;
  isHighUsageWarning: boolean;
}

export function calculateElectricityCharge(
  input: ElectricityCalculationInput
): ElectricityCalculationResult {
  const { previousReading, currentReading, ratePaise } = input;
  if (!Number.isInteger(previousReading) || !Number.isInteger(currentReading)) {
    throw new Error("Meter readings must be whole integers");
  }
  if (previousReading < 0 || currentReading < 0) {
    throw new Error("Meter readings cannot be negative");
  }
  if (ratePaise < 0) {
    throw new Error("Electricity rate cannot be negative");
  }
  if (currentReading < previousReading && !input.allowReplacement) {
    throw new Error(
      `Current reading (${currentReading}) cannot be lower than previous reading (${previousReading})`
    );
  }
  const consumedUnits = input.allowReplacement && currentReading < previousReading
    ? currentReading
    : currentReading - previousReading;
  const amountPaise = consumedUnits * ratePaise;
  const isHighUsageWarning = consumedUnits > 500;

  return {
    consumedUnits,
    amountPaise,
    isHighUsageWarning,
  };
}

export interface BillCalculationInput {
  fixedRentPaise: number;
  electricityChargesPaise: number;
  otherChargesPaise?: number;
  discountPaise?: number;
  previousOutstandingPaise?: number;
  lateFeePaise?: number;
}

export interface BillCalculationResult {
  currentBillPaise: number;
  totalPayablePaise: number;
}

export function calculateBillTotals(input: BillCalculationInput): BillCalculationResult {
  const fixedRent = Math.max(0, Math.trunc(input.fixedRentPaise));
  const electricity = Math.max(0, Math.trunc(input.electricityChargesPaise));
  const other = Math.max(0, Math.trunc(input.otherChargesPaise ?? 0));
  const discount = Math.max(0, Math.trunc(input.discountPaise ?? 0));
  const prevOutstanding = Math.max(0, Math.trunc(input.previousOutstandingPaise ?? 0));
  const lateFee = Math.max(0, Math.trunc(input.lateFeePaise ?? 0));

  const currentBillPaise = Math.max(0, fixedRent + electricity + other - discount);
  const totalPayablePaise = Math.max(0, prevOutstanding + currentBillPaise + lateFee);

  return {
    currentBillPaise,
    totalPayablePaise,
  };
}

export function applyPaymentToBalance(
  totalPayablePaise: number,
  alreadyPaidPaise: number,
  newPaymentPaise: number
): {
  newPaidPaise: number;
  remainingBalancePaise: number;
  status: "UNPAID" | "PARTIALLY_PAID" | "PAID";
} {
  if (newPaymentPaise <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }
  const newPaidPaise = alreadyPaidPaise + newPaymentPaise;
  const remainingBalancePaise = Math.max(0, totalPayablePaise - newPaidPaise);
  const status =
    remainingBalancePaise === 0
      ? "PAID"
      : newPaidPaise > 0
      ? "PARTIALLY_PAID"
      : "UNPAID";

  return {
    newPaidPaise,
    remainingBalancePaise,
    status,
  };
}
