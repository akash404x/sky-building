import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AuthError, recordAuditLog, requireRoles, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deletePrivateFile } from "@/services/storage.service";

const schema = z.object({
  entityType: z.enum([
    "rooms",
    "tenants",
    "meters",
    "bills",
    "payments",
    "receipts",
    "audit",
    "complaints",
    "announcements",
    "conversations",
    "enquiries",
    "expenses",
    "documents",
    "visitors",
  ]),
  ids: z.array(z.string().min(1)).min(1, "Select at least one item to delete"),
  password: z.string().min(1, "Admin password is required"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid delete request" },
        { status: 400 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.id },
      select: { passwordHash: true },
    });
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const validPassword = await verifyPassword(parsed.data.password, dbUser.passwordHash);
    if (!validPassword) {
      await recordAuditLog({
        actorId: session.id,
        actorRole: session.role,
        action: "BULK_DELETE_FAILED_AUTH",
        entityType: parsed.data.entityType,
        reason: "Incorrect admin password provided for bulk delete",
      });
      return NextResponse.json(
        { error: "Incorrect password. Nothing was deleted." },
        { status: 401 }
      );
    }

    const { entityType, ids } = parsed.data;
    let deletedCount = 0;

    switch (entityType) {
      case "rooms": {
        const rooms = await prisma.room.findMany({
          where: { id: { in: ids } },
          include: {
            tenancies: { where: { status: { in: ["ACTIVE", "NOTICE_PERIOD"] } } },
            bills: {
              select: {
                paymentQrKey: true,
                payments: { select: { proofUrl: true } },
                receipts: { select: { pdfStorageKey: true } },
              },
            },
            documents: { select: { storageKey: true } },
          },
        });
        const occupied = rooms.filter((r) => r.tenancies.length > 0);
        if (occupied.length > 0) {
          return NextResponse.json(
            {
              error: `Cannot delete occupied room(s): ${occupied
                .map((r) => r.roomNumber)
                .join(", ")}. Remove active tenants first.`,
            },
            { status: 400 }
          );
        }
        const qrKeys = new Set<string>();
        for (const room of rooms) {
          for (const b of room.bills) {
            if (b.paymentQrKey) qrKeys.add(b.paymentQrKey);
            for (const p of b.payments) await deletePrivateFile(p.proofUrl);
            for (const r of b.receipts) await deletePrivateFile(r.pdfStorageKey);
          }
          for (const d of room.documents) await deletePrivateFile(d.storageKey);
        }
        for (const qrKey of qrKeys) {
          const remaining = await prisma.bill.count({
            where: { paymentQrKey: qrKey, roomId: { notIn: ids } },
          });
          if (remaining === 0) await deletePrivateFile(qrKey);
        }
        await prisma.$transaction(async (tx) => {
          await tx.meter.deleteMany({ where: { roomId: { in: ids } } });
          const res = await tx.room.deleteMany({ where: { id: { in: ids } } });
          deletedCount = res.count;
        });
        break;
      }

      case "tenants": {
        const tenants = await prisma.tenant.findMany({
          where: { id: { in: ids } },
          include: {
            tenancies: { select: { roomId: true } },
            bills: { select: { paymentQrKey: true } },
            payments: { select: { proofUrl: true } },
            receipts: { select: { pdfStorageKey: true } },
            documents: { select: { storageKey: true } },
          },
        });
        const roomIds = tenants.flatMap((t) => t.tenancies.map((tn) => tn.roomId));
        const userIds = tenants.map((t) => t.userId).filter((u): u is string => Boolean(u));

        const qrKeys = new Set<string>();
        for (const t of tenants) {
          for (const b of t.bills) {
            if (b.paymentQrKey) qrKeys.add(b.paymentQrKey);
          }
          for (const p of t.payments) await deletePrivateFile(p.proofUrl);
          for (const r of t.receipts) await deletePrivateFile(r.pdfStorageKey);
          for (const d of t.documents) await deletePrivateFile(d.storageKey);
        }
        for (const qrKey of qrKeys) {
          const remaining = await prisma.bill.count({
            where: { paymentQrKey: qrKey, tenantId: { notIn: ids } },
          });
          if (remaining === 0) await deletePrivateFile(qrKey);
        }

        await prisma.$transaction(async (tx) => {
          if (roomIds.length > 0) {
            await tx.room.updateMany({
              where: { id: { in: roomIds } },
              data: { status: "VACANT", isPubliclyAvailable: true },
            });
          }
          const res = await tx.tenant.deleteMany({ where: { id: { in: ids } } });
          deletedCount = res.count;
          if (userIds.length > 0) {
            await tx.user.deleteMany({ where: { id: { in: userIds } } });
          }
        });
        break;
      }

      case "meters": {
        const res = await prisma.meter.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "bills": {
        const bills = await prisma.bill.findMany({
          where: { id: { in: ids } },
          include: { payments: { select: { proofUrl: true } } },
        });
        const qrKeys = new Set<string>();
        for (const b of bills) {
          if (b.paymentQrKey) qrKeys.add(b.paymentQrKey);
          for (const p of b.payments) await deletePrivateFile(p.proofUrl);
        }
        for (const qrKey of qrKeys) {
          const remaining = await prisma.bill.count({
            where: { paymentQrKey: qrKey, id: { notIn: ids } },
          });
          if (remaining === 0) await deletePrivateFile(qrKey);
        }
        const res = await prisma.bill.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "payments": {
        const payments = await prisma.payment.findMany({
          where: { id: { in: ids } },
          select: { proofUrl: true },
        });
        for (const p of payments) await deletePrivateFile(p.proofUrl);
        const res = await prisma.payment.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "receipts": {
        const receipts = await prisma.receipt.findMany({
          where: { id: { in: ids } },
          select: { pdfStorageKey: true },
        });
        for (const r of receipts) await deletePrivateFile(r.pdfStorageKey);
        const res = await prisma.receipt.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "audit": {
        const res = await prisma.financialLedger.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "complaints": {
        const res = await prisma.complaint.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "announcements": {
        const res = await prisma.announcement.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "conversations": {
        const res = await prisma.conversation.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "enquiries": {
        const res = await prisma.enquiry.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "expenses": {
        const res = await prisma.expense.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "documents": {
        const docs = await prisma.document.findMany({
          where: { id: { in: ids } },
          select: { storageKey: true },
        });
        for (const d of docs) await deletePrivateFile(d.storageKey);
        const res = await prisma.document.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }

      case "visitors": {
        const res = await prisma.visitor.deleteMany({ where: { id: { in: ids } } });
        deletedCount = res.count;
        break;
      }
    }

    await recordAuditLog({
      actorId: session.id,
      actorRole: session.role,
      action: "BULK_DELETE_EXECUTED",
      entityType,
      newValue: { deletedCount },
    });

    return NextResponse.json({ ok: true, deletedCount });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[api/admin/bulk-delete]", err);
    return NextResponse.json({ error: "Bulk delete failed" }, { status: 500 });
  }
}
