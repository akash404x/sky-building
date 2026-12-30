import { PrismaClient } from "@prisma/client";
import { deleteFile, getBucketStats } from "../lib/storage";

const prisma = new PrismaClient();

async function main() {
  console.log("[reset-test-data] Cleaning all test operational data (keeping Admins, Buildings, Floors)...");

  // Delete R2 / storage files referenced in DB
  const [bills, payments, receipts, docs] = await Promise.all([
    prisma.bill.findMany({ select: { paymentQrKey: true } }),
    prisma.payment.findMany({ select: { proofUrl: true } }),
    prisma.receipt.findMany({ select: { pdfStorageKey: true } }),
    prisma.document.findMany({ select: { storageKey: true } }),
  ]);

  for (const b of bills) await deleteFile(b.paymentQrKey);
  for (const p of payments) await deleteFile(p.proofUrl);
  for (const r of receipts) await deleteFile(r.pdfStorageKey);
  for (const d of docs) await deleteFile(d.storageKey);

  // Clear all operational tables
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
  await prisma.room.deleteMany();

  // Delete non-admin users (tenants / staff created during testing)
  await prisma.staffProfile.deleteMany();
  await prisma.user.deleteMany({
    where: { role: { notIn: ["SUPER_ADMIN", "ADMIN"] } },
  });

  // Reset sequence counters for operational entities (keep SB-B building counter)
  await prisma.sequenceCounter.deleteMany({
    where: { prefix: { not: "SB-B" } },
  });

  const stats = await getBucketStats();
  console.log("[reset-test-data] Done! Remaining R2 objects:", stats.totalObjects);
}

main()
  .catch((e) => {
    console.error("[reset-test-data] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
