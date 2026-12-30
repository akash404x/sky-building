import type { Prisma } from "@prisma/client";

export async function nextSequenceCode(
  tx: Prisma.TransactionClient,
  prefix: string,
  padLength = 5
): Promise<string> {
  const counter = await tx.sequenceCounter.upsert({
    where: { prefix },
    create: { prefix, currentValue: 1 },
    update: { currentValue: { increment: 1 } },
  });
  const padded = String(counter.currentValue).padStart(padLength, "0");
  return `${prefix}-${padded}`;
}

export function getCurrentYearIST(): number {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  });
  return Number(formatter.format(new Date()));
}

export function getCurrentBillingPeriodIST(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  });
  return formatter.format(new Date()); // YYYY-MM
}

export function billingPeriodToSortKey(period: string): number {
  const [yStr, mStr] = period.split("-");
  const y = Number(yStr) || 0;
  const m = Number(mStr) || 0;
  return y * 100 + m;
}

export function compareBillingPeriodsDesc(a: string, b: string): number {
  return billingPeriodToSortKey(b) - billingPeriodToSortKey(a);
}
