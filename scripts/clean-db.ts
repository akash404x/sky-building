import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("[clean-db] Removing all pre-filled demo records...");

  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.enquiry.deleteMany();
  await prisma.visitor.deleteMany();
  await prisma.document.deleteMany();
  await prisma.complaintComment.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.announcementRead.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.financialLedger.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.depositTransaction.deleteMany();
  await prisma.securityDeposit.deleteMany();
  await prisma.gatewayEvent.deleteMany();
  await prisma.receipt.deleteMany();
  await prisma.refund.deleteMany();
  await prisma.paymentAllocation.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.billItem.deleteMany();
  await prisma.bill.deleteMany();
  await prisma.billingCycle.deleteMany();
  await prisma.meterReading.deleteMany();
  await prisma.meter.deleteMany();
  await prisma.occupant.deleteMany();
  await prisma.tenancy.deleteMany();
  await prisma.tenantInvitation.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.staffProfile.deleteMany();
  await prisma.room.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.building.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.sequenceCounter.deleteMany();
  await prisma.systemSetting.deleteMany();
  await prisma.backupRecord.deleteMany();
  await prisma.jobExecution.deleteMany();

  // Remove any local demo storage/email files
  for (const dirName of [".local-storage", ".local-emails"]) {
    const dirPath = path.resolve(process.cwd(), dirName);
    await fs.rm(dirPath, { recursive: true, force: true });
  }

  console.log("[clean-db] All pre-filled tenants, payments, bills, receipts, and demo files removed.");
}

main()
  .catch((e) => {
    console.error("[clean-db] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
