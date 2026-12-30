import { NextRequest, NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { markOverdueBills } from "@/services/billing.service";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${getEnv().CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const job = await prisma.jobExecution.create({
    data: {
      jobName: "reminders-and-overdue",
      status: "STARTED",
    },
  });

  try {
    const overdueCount = await markOverdueBills();
    const unpaidBills = await prisma.bill.findMany({
      where: { status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] }, balancePaise: { gt: 0 } },
      include: { tenant: true },
    });

    let notified = 0;
    for (const bill of unpaidBills) {
      if (bill.tenant.userId) {
        await prisma.notification.create({
          data: {
            userId: bill.tenant.userId,
            type: bill.status === "OVERDUE" ? "OVERDUE_PAYMENT" : "PAYMENT_REMINDER",
            title:
              bill.status === "OVERDUE"
                ? `Overdue Bill Reminder (${bill.billCode})`
                : `Rent Payment Reminder (${bill.billCode})`,
            body: `Outstanding balance: ₹${(bill.balancePaise / 100).toLocaleString("en-IN")}`,
            linkUrl: "/tenant/current-bill",
          },
        });
        notified += 1;
      }
    }

    await prisma.jobExecution.update({
      where: { id: job.id },
      data: {
        status: "SUCCEEDED",
        summary: `Marked ${overdueCount} overdue bills; sent ${notified} reminders`,
        finishedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, overdueCount, notified });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Job failed";
    await prisma.jobExecution.update({
      where: { id: job.id },
      data: { status: "FAILED", errorMessage: msg, finishedAt: new Date() },
    });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
