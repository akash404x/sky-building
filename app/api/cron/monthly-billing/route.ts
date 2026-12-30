import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getCurrentBillingPeriodIST } from "@/lib/sequence";
import { generateMonthlyBills } from "@/services/billing.service";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const secret = getEnv().CRON_SECRET;
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const period = getCurrentBillingPeriodIST();
  const idempotencyKey = `monthly-billing:${period}`;

  const existing = await prisma.jobExecution.findUnique({
    where: { idempotencyKey },
  });
  if (existing && existing.status === "SUCCEEDED") {
    return NextResponse.json({ skipped: true, reason: "Already executed for period", period });
  }

  const job = await prisma.jobExecution.create({
    data: {
      jobName: "monthly-billing",
      idempotencyKey,
      status: "STARTED",
    },
  });

  try {
    const buildings = await prisma.building.findMany({ where: { status: "ACTIVE" } });
    const admin = await prisma.user.findFirst({ where: { role: "SUPER_ADMIN" } });
    let totalCreated = 0;

    for (const b of buildings) {
      const res = await generateMonthlyBills({
        buildingId: b.id,
        billingPeriod: period,
        actorId: admin?.id ?? "CRON_SYSTEM",
      });
      totalCreated += res.createdBills.length;
    }

    await prisma.jobExecution.update({
      where: { id: job.id },
      data: {
        status: "SUCCEEDED",
        summary: `Prepared ${totalCreated} draft bills for ${period}`,
        finishedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, period, totalCreated });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Job failed";
    await prisma.jobExecution.update({
      where: { id: job.id },
      data: { status: "FAILED", errorMessage: msg, finishedAt: new Date() },
    });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
