"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ComplaintStatus, ExpenseCategory, PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, recordAuditLog, requireRoles, verifyPassword } from "@/lib/auth";
import { rupeesToPaise } from "@/lib/money";
import { getCurrentYearIST, nextSequenceCode } from "@/lib/sequence";
import { parseFacilitiesFromForm } from "@/lib/facilities";
import {
  generateMonthlyBills,
  generateMonthlyBillsForAllBuildings,
  publishBillingCycle,
  recordMeterReading,
} from "@/services/billing.service";
import {
  recordManualPayment,
  rejectPendingPayment,
  settleCapturedPayment,
} from "@/services/payment.service";
import { settleSecurityDeposit } from "@/services/deposit.service";
import { deletePrivateFile } from "@/services/storage.service";

export async function createBuildingAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim() || "Sky Building Owner";
  const contactNumber = String(formData.get("contactNumber") ?? "").trim();
  const rawEmail = String(formData.get("email") ?? "").trim();
  const totalFloors = Math.max(1, Math.min(50, Number(formData.get("totalFloors") ?? 1)));

  if (!name || !address) {
    throw new Error("Building name and address are required");
  }

  const [user, code] = await Promise.all([
    requireRoles(["SUPER_ADMIN", "ADMIN"]),
    nextSequenceCode(prisma, "SB-B", 3),
  ]);
  const email = rawEmail || user.email;

  const floorData = Array.from({ length: totalFloors }, (_, idx) => ({
    floorNumber: idx,
    name:
      idx === 0
        ? "Ground Floor"
        : idx === 1
        ? "First Floor"
        : idx === 2
        ? "Second Floor"
        : idx === 3
        ? "Third Floor"
        : `Floor ${idx}`,
  }));

  const building = await prisma.building.create({
    data: {
      code,
      name,
      address,
      ownerName,
      contactNumber,
      email,
      totalFloors,
      status: "ACTIVE",
      facilities: ["24/7 Water Supply", "Individual Sub-Meters", "CCTV Surveillance", "Wi-Fi"],
      photos: [],
      floors: {
        create: floorData,
      },
    },
  });

  void recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "BUILDING_CREATED",
    entityType: "Building",
    entityId: building.id,
    newValue: { code, name, totalFloors },
  });

  revalidatePath("/admin/buildings");
  revalidatePath("/admin/floors");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/dashboard");
  revalidatePath("/building");
}

export async function updateBuildingAction(formData: FormData) {
  const buildingId = String(formData.get("buildingId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim() || "Sky Building Owner";
  const contactNumber = String(formData.get("contactNumber") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();

  if (!buildingId || !name || !address) {
    throw new Error("Building ID, name, and address are required");
  }

  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const updated = await prisma.building.update({
    where: { id: buildingId },
    data: {
      name,
      address,
      ownerName,
      contactNumber,
      email: email || user.email,
    },
    select: { id: true, code: true, name: true },
  });

  void recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "BUILDING_UPDATED",
    entityType: "Building",
    entityId: updated.id,
    newValue: { code: updated.code, name, address, ownerName, contactNumber },
  });

  revalidatePath("/admin/buildings");
  revalidatePath("/admin/floors");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/dashboard");
  revalidatePath("/building");
}

export async function deleteBuildingAction(formData: FormData) {
  const buildingId = String(formData.get("buildingId") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!buildingId) {
    throw new Error("Building ID is required");
  }
  if (!password) {
    throw new Error("Admin password is required to delete a building");
  }

  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const [dbUser, building] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true },
    }),
    prisma.building.findUnique({
      where: { id: buildingId },
      include: {
        tenancies: {
          where: { status: { in: ["ACTIVE", "NOTICE_PERIOD"] } },
          select: { id: true },
        },
        bills: {
          select: {
            paymentQrKey: true,
            payments: { select: { proofUrl: true } },
            receipts: { select: { pdfStorageKey: true } },
          },
        },
        documents: { select: { storageKey: true } },
      },
    }),
  ]);

  if (!dbUser || !(await verifyPassword(password, dbUser.passwordHash))) {
    throw new Error("Incorrect admin password. Building was not deleted.");
  }

  if (!building) {
    throw new Error("Building not found");
  }

  if (building.tenancies.length > 0) {
    throw new Error(
      `Cannot delete "${building.name}" because it has active tenant(s). Move out or remove active tenants first.`
    );
  }

  // Delete any stored R2/local files belonging to this building
  const fileKeys = new Set<string>();
  for (const b of building.bills) {
    if (b.paymentQrKey) fileKeys.add(b.paymentQrKey);
    for (const p of b.payments) if (p.proofUrl) fileKeys.add(p.proofUrl);
    for (const r of b.receipts) if (r.pdfStorageKey) fileKeys.add(r.pdfStorageKey);
  }
  for (const d of building.documents) {
    if (d.storageKey) fileKeys.add(d.storageKey);
  }
  for (const key of fileKeys) {
    await deletePrivateFile(key);
  }

  // Cascades floors, rooms, meters, billingCycles, bills, etc.
  await prisma.building.delete({ where: { id: building.id } });

  void recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "BUILDING_DELETED",
    entityType: "Building",
    entityId: building.id,
    previousValue: { code: building.code, name: building.name },
  });

  revalidatePath("/admin/buildings");
  revalidatePath("/admin/floors");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/meters");
  revalidatePath("/admin/billing");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/storage");
  revalidatePath("/building");
  revalidatePath("/available-rooms");
}

export async function createFloorAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const buildingId = String(formData.get("buildingId") ?? "");
  const floorNumber = Number(formData.get("floorNumber") ?? 0);
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!buildingId || !name || !Number.isInteger(floorNumber)) {
    throw new Error("Building, floor number, and floor name are required");
  }

  const [floor] = await Promise.all([
    prisma.floor.create({
      data: {
        buildingId,
        floorNumber,
        name,
        description,
      },
    }),
    prisma.building.update({
      where: { id: buildingId },
      data: { totalFloors: { increment: 1 } },
    }),
  ]);

  void recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "FLOOR_CREATED",
    entityType: "Floor",
    entityId: floor.id,
    newValue: { buildingId, floorNumber, name },
  });

  revalidatePath("/admin/floors");
  revalidatePath("/admin/buildings");
  revalidatePath("/admin/rooms");
  revalidatePath("/building");
}

export async function createRoomAction(formData: FormData) {
  const floorId = String(formData.get("floorId"));
  const roomNumber = String(formData.get("roomNumber")).trim();
  const roomType = String(formData.get("roomType") ?? "Single Studio").trim();
  const monthlyRentPaise = rupeesToPaise(String(formData.get("monthlyRent")));
  const securityDepositPaise = rupeesToPaise(String(formData.get("securityDeposit")));
  const electricityRatePaise = rupeesToPaise(String(formData.get("electricityRate") ?? "8"));
  const roomSizeSqFt = formData.get("roomSizeSqFt")
    ? Number(formData.get("roomSizeSqFt"))
    : null;
  const description = String(formData.get("description") ?? "").trim();
  const facilities = parseFacilitiesFromForm(formData);
  const isPubliclyAvailable = formData.get("isPubliclyAvailable") === "on";

  // Run auth, floor lookup, and sequence generation in parallel (1 round-trip).
  const [user, floor, roomCode, meterCode] = await Promise.all([
    requireRoles(["SUPER_ADMIN", "ADMIN"]),
    prisma.floor.findUnique({ where: { id: floorId }, select: { buildingId: true } }),
    nextSequenceCode(prisma, "SB-R"),
    nextSequenceCode(prisma, "SB-M"),
  ]);
  if (!floor) throw new Error("Selected floor not found");

  // Single nested write creates room + meter atomically in 1 round-trip.
  const room = await prisma.room.create({
    data: {
      roomCode,
      buildingId: floor.buildingId,
      floorId,
      roomNumber,
      roomType,
      monthlyRentPaise,
      securityDepositPaise,
      electricityRatePaise,
      roomSizeSqFt,
      description,
      facilities,
      status: "VACANT",
      isPubliclyAvailable,
      meters: {
        create: {
          meterCode,
          meterNumber: `MTR-${roomNumber}`,
          buildingId: floor.buildingId,
          meterType: "INDIVIDUAL",
          initialReading: 0,
          currentReading: 0,
          ratePaise: electricityRatePaise,
          status: "ACTIVE",
        },
      },
    },
    select: { id: true },
  });

  // Non-blocking audit log so the UI responds immediately.
  void recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "ROOM_CREATED",
    entityType: "Room",
    entityId: room.id,
    newValue: { roomCode, roomNumber, monthlyRentPaise },
  });

  revalidatePath("/admin/rooms");
  revalidatePath("/admin/buildings");
  revalidatePath("/available-rooms");
}

export async function updateRoomAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const roomId = String(formData.get("roomId"));
  const floorId = String(formData.get("floorId"));
  const floor = await prisma.floor.findUnique({ where: { id: floorId } });
  if (!floor) throw new Error("Selected floor not found");

  const roomNumber = String(formData.get("roomNumber")).trim();
  const roomType = String(formData.get("roomType") ?? "Single Studio").trim();
  const monthlyRentPaise = rupeesToPaise(String(formData.get("monthlyRent")));
  const securityDepositPaise = rupeesToPaise(String(formData.get("securityDeposit")));
  const electricityRatePaise = rupeesToPaise(String(formData.get("electricityRate") ?? "8"));
  const roomSizeSqFt = formData.get("roomSizeSqFt")
    ? Number(formData.get("roomSizeSqFt"))
    : null;
  const status = String(formData.get("status") ?? "VACANT") as
    | "VACANT"
    | "OCCUPIED"
    | "RESERVED"
    | "MAINTENANCE"
    | "INACTIVE";
  const isPubliclyAvailable = formData.get("isPubliclyAvailable") === "on";
  const description = String(formData.get("description") ?? "").trim();
  const maintenanceNotes = String(formData.get("maintenanceNotes") ?? "").trim();
  const facilities = parseFacilitiesFromForm(formData);

  await prisma.$transaction(async (tx) => {
    await tx.room.update({
      where: { id: roomId },
      data: {
        buildingId: floor.buildingId,
        floorId: floor.id,
        roomNumber,
        roomType,
        monthlyRentPaise,
        securityDepositPaise,
        electricityRatePaise,
        roomSizeSqFt,
        status,
        isPubliclyAvailable,
        description,
        maintenanceNotes,
        facilities,
      },
    });

    await tx.meter.updateMany({
      where: { roomId, status: "ACTIVE" },
      data: {
        buildingId: floor.buildingId,
        ratePaise: electricityRatePaise,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "ROOM_UPDATED",
        entityType: "Room",
        entityId: roomId,
        newValue: { roomNumber, monthlyRentPaise, status, isPubliclyAvailable },
      },
    });
  });

  revalidatePath(`/admin/rooms/${roomId}`);
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/buildings");
  revalidatePath("/available-rooms");
  redirect("/admin/rooms");
}

export async function deleteRoomAction(roomId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const room = await prisma.room.findUnique({
    where: { id: roomId },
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

  if (!room) throw new Error("Room not found");
  if (room.tenancies.length > 0) {
    throw new Error("Cannot delete an occupied room. Remove or move out the active tenant first.");
  }

  const qrKeys = new Set<string>();
  for (const b of room.bills) {
    if (b.paymentQrKey) qrKeys.add(b.paymentQrKey);
    for (const p of b.payments) await deletePrivateFile(p.proofUrl);
    for (const r of b.receipts) await deletePrivateFile(r.pdfStorageKey);
  }
  for (const qrKey of qrKeys) {
    const remaining = await prisma.bill.count({
      where: { paymentQrKey: qrKey, roomId: { not: roomId } },
    });
    if (remaining === 0) await deletePrivateFile(qrKey);
  }
  for (const d of room.documents) {
    await deletePrivateFile(d.storageKey);
  }

  await prisma.$transaction(async (tx) => {
    await tx.meter.deleteMany({
      where: { roomId, meterType: "INDIVIDUAL" },
    });
    await tx.room.delete({ where: { id: roomId } });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "ROOM_DELETED",
        entityType: "Room",
        entityId: roomId,
        previousValue: { roomCode: room.roomCode, roomNumber: room.roomNumber },
      },
    });
  });

  revalidatePath("/admin/rooms");
  revalidatePath("/admin/buildings");
  revalidatePath("/admin/floors");
  revalidatePath("/admin/meters");
  revalidatePath("/admin/storage");
  revalidatePath("/available-rooms");
}

export async function createTenantAndAssignAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const fullName = String(formData.get("fullName") ?? "").trim() || "New Resident";
  const email = String(formData.get("email")).toLowerCase().trim();
  const mobile = String(formData.get("mobile") ?? "").trim();
  const roomId = String(formData.get("roomId"));
  const password = String(formData.get("password"));
  const initialReading = Number(formData.get("initialReading") ?? 0);
  const hasOutstanding = String(formData.get("hasOutstanding") ?? "no") === "yes";
  const rawOutstanding = String(formData.get("openingOutstanding") ?? "").trim();
  const openingOutstandingPaise =
    hasOutstanding && rawOutstanding ? Math.max(0, rupeesToPaise(rawOutstanding)) : 0;
  const outstandingNote =
    String(formData.get("outstandingNote") ?? "").trim() ||
    "Opening previous outstanding balance";

  if (!email || !password) {
    throw new Error("Login email and temporary password are required");
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    include: { meters: { where: { status: "ACTIVE" } } },
  });
  if (!room || room.status === "OCCUPIED") {
    throw new Error("Selected room is not available for assignment");
  }

  const passwordHash = await hashPassword(password);

  await prisma.$transaction(async (tx) => {
    const newUser = await tx.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        mobile: mobile || null,
        role: "TENANT",
        mustChangePassword: true,
        profileCompleted: false,
      },
    });

    const tenantCode = await nextSequenceCode(tx, "SB-T");
    const tenant = await tx.tenant.create({
      data: {
        tenantCode,
        userId: newUser.id,
        fullName,
        mobile,
        email: "", // Tenant will enter their real email for receipts during onboarding
        status: "ACTIVE",
      },
    });

    const tenancy = await tx.tenancy.create({
      data: {
        tenantId: tenant.id,
        roomId: room.id,
        buildingId: room.buildingId,
        monthlyRentPaise: room.monthlyRentPaise,
        electricityRatePaise: room.electricityRatePaise,
        depositExpectedPaise: room.securityDepositPaise,
        joiningDate: new Date(),
        agreementStartDate: new Date(),
        dueDayOfMonth: 5,
        status: "ACTIVE",
        onboardingCompleted: true,
      },
    });

    await tx.room.update({
      where: { id: room.id },
      data: { status: "OCCUPIED", isPubliclyAvailable: false },
    });

    if (room.meters[0] && initialReading >= 0) {
      await tx.meter.update({
        where: { id: room.meters[0].id },
        data: { initialReading, currentReading: initialReading },
      });
    }

    const depCode = await nextSequenceCode(tx, "SB-DEP");
    const deposit = await tx.securityDeposit.create({
      data: {
        depositCode: depCode,
        tenancyId: tenancy.id,
        tenantId: tenant.id,
        roomId: room.id,
        amountPaise: room.securityDepositPaise,
        heldAmountPaise: room.securityDepositPaise,
        receivedDate: new Date(),
        paymentMethod: "BANK_TRANSFER",
        status: "HELD",
      },
    });

    await tx.depositTransaction.create({
      data: {
        depositId: deposit.id,
        type: "RECEIVED",
        amountPaise: room.securityDepositPaise,
        description: "Initial security deposit at onboarding",
        approvedById: user.id,
      },
    });

    if (openingOutstandingPaise > 0) {
      const year = getCurrentYearIST();
      const billCode = await nextSequenceCode(tx, `SB-BILL-${year}`);
      await tx.bill.create({
        data: {
          billCode,
          tenancyId: tenancy.id,
          tenantId: tenant.id,
          roomId: room.id,
          buildingId: room.buildingId,
          billingPeriod: "OPENING",
          fixedRentPaise: 0,
          electricityChargesPaise: 0,
          otherChargesPaise: openingOutstandingPaise,
          discountPaise: 0,
          previousOutstandingPaise: 0,
          lateFeePaise: 0,
          currentBillPaise: openingOutstandingPaise,
          totalPayablePaise: openingOutstandingPaise,
          paidAmountPaise: 0,
          balancePaise: openingOutstandingPaise,
          dueDate: new Date(),
          status: "UNPAID",
          notes: outstandingNote,
          publishedAt: new Date(),
          items: {
            create: [
              {
                itemType: "OTHER_CHARGE",
                description: outstandingNote,
                quantity: 1,
                unitPricePaise: openingOutstandingPaise,
                amountPaise: openingOutstandingPaise,
              },
            ],
          },
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "TENANT_ONBOARDED",
        entityType: "Tenant",
        entityId: tenant.id,
        newValue: {
          tenantCode,
          fullName,
          roomNumber: room.roomNumber,
          openingOutstandingPaise,
        },
      },
    });
  });

  revalidatePath("/admin/tenants");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/billing");
  revalidatePath("/admin/payments");
  revalidatePath("/admin/dashboard");
}

export async function recordMeterReadingAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "STAFF"]);
  const meterId = String(formData.get("meterId"));
  const billingPeriod = String(formData.get("billingPeriod"));
  const currentReading = Number(formData.get("currentReading"));

  await recordMeterReading({
    meterId,
    billingPeriod,
    currentReading,
    enteredById: user.id,
    autoApprove: user.role !== "STAFF",
  });

  revalidatePath("/admin/readings");
  revalidatePath("/admin/meters");
  revalidatePath("/staff/readings");
}

export async function recordMeterReadingSafeAction(
  formData: FormData
): Promise<{ ok: boolean; message: string }> {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "STAFF"]);
    const meterId = String(formData.get("meterId") ?? "");
    const billingPeriod = String(formData.get("billingPeriod") ?? "").trim();
    const currentReading = Number(formData.get("currentReading"));

    if (!meterId || !billingPeriod || Number.isNaN(currentReading)) {
      return { ok: false, message: "Please select a meter, month, and valid reading." };
    }

    const reading = await recordMeterReading({
      meterId,
      billingPeriod,
      currentReading,
      enteredById: user.id,
      autoApprove: user.role !== "STAFF",
    });

    revalidatePath("/admin/readings");
    revalidatePath("/admin/meters");
    revalidatePath("/staff/readings");
    return {
      ok: true,
      message: `Saved ${billingPeriod}: ${reading.consumedUnits} units (₹${(
        reading.amountPaise / 100
      ).toLocaleString("en-IN")}).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Failed to save meter reading.",
    };
  }
}

export async function approveReadingAction(readingId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.meterReading.update({
    where: { id: readingId },
    data: { approvalStatus: "APPROVED", approvedById: user.id },
  });
  revalidatePath("/admin/readings");
}

export async function deleteMeterReadingAction(readingId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const reading = await prisma.meterReading.findUnique({
    where: { id: readingId },
    include: { meter: { select: { id: true, currentReading: true, meterNumber: true } } },
  });
  if (!reading) return;

  await prisma.meterReading.delete({ where: { id: reading.id } });

  // Roll back the meter's current reading if we just deleted the latest reading
  if (reading.meter.currentReading === reading.currentReading) {
    await prisma.meter.update({
      where: { id: reading.meter.id },
      data: { currentReading: reading.previousReading },
    });
  }

  void recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "METER_READING_DELETED",
    entityType: "MeterReading",
    entityId: reading.id,
    previousValue: {
      meterNumber: reading.meter.meterNumber,
      billingPeriod: reading.billingPeriod,
      currentReading: reading.currentReading,
    },
  });

  revalidatePath("/admin/readings");
  revalidatePath("/admin/meters");
  revalidatePath("/staff/readings");
}

export async function generateBillsAction(
  formData: FormData
): Promise<{ ok: boolean; message: string }> {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const buildingId = String(formData.get("buildingId") ?? "ALL");
    const billingPeriod = String(formData.get("billingPeriod") ?? "").trim();

    if (!billingPeriod) {
      return { ok: false, message: "Please select a billing month and year." };
    }

    if (buildingId === "ALL") {
      const res = await generateMonthlyBillsForAllBuildings({
        billingPeriod,
        actorId: user.id,
      });
      revalidatePath("/admin/billing");
      revalidatePath("/admin/dashboard");
      return {
        ok: true,
        message:
          res.totalCreated > 0
            ? `Generated ${res.totalCreated} draft bill(s) for ${billingPeriod} across ${res.processedBuildings.length} building(s).`
            : `No new draft bills created for ${billingPeriod}. (${res.totalSkipped} already exist or no active tenants.)`,
      };
    }

    const res = await generateMonthlyBills({
      buildingId,
      billingPeriod,
      actorId: user.id,
    });

    revalidatePath("/admin/billing");
    revalidatePath("/admin/dashboard");
    return {
      ok: true,
      message:
        res.createdBills.length > 0
          ? `Generated ${res.createdBills.length} draft bill(s) for ${billingPeriod}.`
          : `No new draft bills created for ${billingPeriod} (${res.skippedCount} already exist or no active tenants).`,
    };
  } catch (err) {
    console.error("[generateBillsAction]", err);
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Failed to generate draft bills. Please try again.",
    };
  }
}

export async function publishCycleAction(billingCycleId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await publishBillingCycle({ billingCycleId, actorId: user.id });
  revalidatePath("/admin/billing");
  revalidatePath("/admin/dashboard");
  revalidatePath("/tenant/dashboard");
  revalidatePath("/tenant/current-bill");
}

export async function publishPeriodAction(
  billingPeriod: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

    const draftCycles = await prisma.billingCycle.findMany({
      where: { billingPeriod, status: "DRAFT" },
      include: {
        building: { select: { name: true } },
        bills: {
          where: { status: "DRAFT" },
          select: { id: true, balancePaise: true, paymentQrKey: true },
        },
      },
    });

    if (draftCycles.length === 0) {
      return { ok: false, message: `No draft cycles found for ${billingPeriod}.` };
    }

    const allDraftBills = draftCycles.flatMap((c) => c.bills);
    const missingQrCount = allDraftBills.filter(
      (b) => b.balancePaise > 0 && !b.paymentQrKey
    ).length;

    if (missingQrCount > 0) {
      return {
        ok: false,
        message: `Cannot publish ${billingPeriod}: ${missingQrCount} bill(s) are missing a Payment QR code. Please upload the QR code first.`,
      };
    }

    let publishedBills = 0;
    for (const cycle of draftCycles) {
      await publishBillingCycle({ billingCycleId: cycle.id, actorId: user.id });
      publishedBills += cycle.bills.length;
    }

    revalidatePath("/admin/billing");
    revalidatePath("/admin/dashboard");
    revalidatePath("/tenant/dashboard");
    revalidatePath("/tenant/current-bill");

    return {
      ok: true,
      message: `Published ${publishedBills} bill(s) for ${billingPeriod} across ${draftCycles.length} building(s).`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Failed to publish bills. Please try again.",
    };
  }
}

export async function unpublishPeriodAction(
  billingPeriod: string
): Promise<{ ok: boolean; message: string }> {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

    const paidBillsCount = await prisma.bill.count({
      where: { billingPeriod, paidAmountPaise: { gt: 0 } },
    });
    if (paidBillsCount > 0) {
      return {
        ok: false,
        message: `Cannot move ${billingPeriod} back to draft because ${paidBillsCount} bill(s) already have payments recorded.`,
      };
    }

    const [cyclesRes, billsRes] = await Promise.all([
      prisma.billingCycle.updateMany({
        where: { billingPeriod, status: "PUBLISHED" },
        data: { status: "DRAFT", publishedAt: null },
      }),
      prisma.bill.updateMany({
        where: {
          billingPeriod,
          status: { in: ["UNPAID", "PUBLISHED", "OVERDUE"] },
          paidAmountPaise: 0,
        },
        data: { status: "DRAFT", publishedAt: null },
      }),
    ]);

    void recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "BILLING_PERIOD_UNPUBLISHED",
      entityType: "BillingCycle",
      entityId: billingPeriod,
      newValue: { cyclesReverted: cyclesRes.count, billsReverted: billsRes.count },
    });

    revalidatePath("/admin/billing");
    revalidatePath("/admin/dashboard");
    revalidatePath("/tenant/dashboard");
    revalidatePath("/tenant/current-bill");

    return {
      ok: true,
      message: `Moved ${billingPeriod} (${billsRes.count} bill(s)) back to Draft / Pending.`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error ? err.message : "Failed to move bills back to draft.",
    };
  }
}

export async function recordManualPaymentAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const billId = String(formData.get("billId"));
  const amountPaise = rupeesToPaise(String(formData.get("amount")));
  const method = String(formData.get("method")) as Exclude<PaymentMethod, "RAZORPAY" | "SIMULATOR">;
  const referenceNumber = String(formData.get("referenceNumber") ?? "").trim();

  const bill = await prisma.bill.findUnique({ where: { id: billId } });
  if (!bill) throw new Error("Bill not found");

  await recordManualPayment({
    tenantId: bill.tenantId,
    billId: bill.id,
    amountPaise,
    method,
    referenceNumber,
    actorId: user.id,
  });

  revalidatePath("/admin/payments");
  revalidatePath("/admin/billing");
  revalidatePath("/admin/receipts");
  revalidatePath("/admin/dashboard");
}

export async function createExpenseAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const buildingId = String(formData.get("buildingId"));
  const category = String(formData.get("category")) as ExpenseCategory;
  const amountPaise = rupeesToPaise(String(formData.get("amount")));
  const description = String(formData.get("description")).trim();
  const vendor = String(formData.get("vendor") ?? "").trim();
  const paymentMethod = String(formData.get("paymentMethod") ?? "UPI") as PaymentMethod;

  await prisma.$transaction(async (tx) => {
    const expenseCode = await nextSequenceCode(tx, "SB-EXP");
    const expense = await tx.expense.create({
      data: {
        expenseCode,
        buildingId,
        category,
        amountPaise,
        expenseDate: new Date(),
        description,
        vendor,
        paymentMethod,
        recordedById: user.id,
      },
    });
    const ledCode = await nextSequenceCode(tx, "SB-LED");
    await tx.financialLedger.create({
      data: {
        entryCode: ledCode,
        buildingId,
        expenseId: expense.id,
        entryType: "EXPENSE_PAID",
        amountPaise,
        direction: "DEBIT",
        actorId: user.id,
        referenceId: expenseCode,
        reason: description,
      },
    });
  });

  revalidatePath("/admin/expenses");
  revalidatePath("/admin/dashboard");
}

export async function updateComplaintStatusAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN", "STAFF"]);
  const complaintId = String(formData.get("complaintId"));
  const status = String(formData.get("status")) as ComplaintStatus;
  const adminResponse = String(formData.get("adminResponse") ?? "").trim();

  await prisma.complaint.update({
    where: { id: complaintId },
    data: {
      status,
      adminResponse: adminResponse || undefined,
      resolvedAt: status === "RESOLVED" || status === "CLOSED" ? new Date() : undefined,
    },
  });

  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "COMPLAINT_UPDATED",
    entityType: "Complaint",
    entityId: complaintId,
    newValue: { status },
  });

  revalidatePath("/admin/complaints");
  revalidatePath("/staff/tasks");
  revalidatePath("/tenant/complaints");
}

export async function createAnnouncementAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const title = String(formData.get("title")).trim();
  const description = String(formData.get("description")).trim();
  const category = String(formData.get("category") ?? "GENERAL") as
    | "GENERAL"
    | "WATER"
    | "ELECTRICITY"
    | "MAINTENANCE"
    | "RENT"
    | "EMERGENCY"
    | "BUILDING_NOTICE";
  const isPinned = formData.get("isPinned") === "on";

  await prisma.announcement.create({
    data: {
      title,
      description,
      category,
      audience: "ALL",
      targetIds: [],
      isPinned,
      createdById: user.id,
    },
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/tenant/notices");
}

export async function sendAdminMessageAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const conversationId = String(formData.get("conversationId"));
  const body = String(formData.get("body")).trim();
  if (!body) return;

  await prisma.$transaction(async (tx) => {
    await tx.message.create({
      data: {
        conversationId,
        senderId: user.id,
        body,
      },
    });
    await tx.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: new Date() },
    });
  });

  revalidatePath("/admin/messages");
  revalidatePath("/tenant/messages");
}

export async function settleDepositAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const depositId = String(formData.get("depositId"));
  const pendingRentPaise = rupeesToPaise(String(formData.get("pendingRent") ?? "0"));
  const finalElectricityPaise = rupeesToPaise(String(formData.get("finalElectricity") ?? "0"));
  const damageDeductionsPaise = rupeesToPaise(String(formData.get("damageDeductions") ?? "0"));
  const damageNotes = String(formData.get("damageNotes") ?? "").trim();

  await settleSecurityDeposit({
    depositId,
    pendingRentPaise,
    finalElectricityPaise,
    damageDeductionsPaise,
    damageNotes,
    actorId: user.id,
  });

  revalidatePath("/admin/deposits");
  revalidatePath("/tenant/deposit");
}

export async function verifySubmittedPaymentAction(paymentId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await settleCapturedPayment({
    paymentId,
    actorId: user.id,
  });

  revalidatePath("/admin/payments");
  revalidatePath("/admin/billing");
  revalidatePath("/admin/receipts");
  revalidatePath("/admin/dashboard");
  revalidatePath("/tenant/dashboard");
  revalidatePath("/tenant/current-bill");
  revalidatePath("/tenant/receipts");
}

export async function rejectSubmittedPaymentAction(formData: FormData) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const paymentId = String(formData.get("paymentId"));
  const reason = String(formData.get("reason") ?? "Invalid or unclear payment proof").trim();

  await rejectPendingPayment({
    paymentId,
    reason,
    actorId: user.id,
  });

  revalidatePath("/admin/payments");
  revalidatePath("/tenant/current-bill");
}

export async function deleteTenantAction(tenantId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: {
      tenancies: { select: { roomId: true } },
      bills: { select: { paymentQrKey: true } },
      payments: { select: { proofUrl: true } },
      receipts: { select: { pdfStorageKey: true } },
      documents: { select: { storageKey: true } },
    },
  });
  if (!tenant) throw new Error("Tenant not found");

  // Clean up stored files to free storage space (guarding shared QR keys)
  const qrKeys = new Set<string>();
  for (const b of tenant.bills) {
    if (b.paymentQrKey) qrKeys.add(b.paymentQrKey);
  }
  for (const qrKey of qrKeys) {
    const remaining = await prisma.bill.count({
      where: { paymentQrKey: qrKey, tenantId: { not: tenantId } },
    });
    if (remaining === 0) await deletePrivateFile(qrKey);
  }
  for (const p of tenant.payments) await deletePrivateFile(p.proofUrl);
  for (const r of tenant.receipts) await deletePrivateFile(r.pdfStorageKey);
  for (const d of tenant.documents) await deletePrivateFile(d.storageKey);

  const roomIds = tenant.tenancies.map((t) => t.roomId);

  await prisma.$transaction(async (tx) => {
    if (roomIds.length > 0) {
      await tx.room.updateMany({
        where: { id: { in: roomIds } },
        data: { status: "VACANT", isPubliclyAvailable: true },
      });
    }

    await tx.tenant.delete({ where: { id: tenant.id } });

    if (tenant.userId) {
      await tx.user.delete({ where: { id: tenant.userId } }).catch(() => {});
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "TENANT_DELETED",
        entityType: "Tenant",
        entityId: tenant.id,
        previousValue: { tenantCode: tenant.tenantCode, fullName: tenant.fullName },
      },
    });
  });

  revalidatePath("/admin/tenants");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/buildings");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/storage");
  revalidatePath("/available-rooms");
}

export async function deleteBillAction(billId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const bill = await prisma.bill.findUnique({
    where: { id: billId },
    include: { payments: { select: { proofUrl: true } } },
  });
  if (!bill) throw new Error("Bill not found");

  if (bill.paymentQrKey) {
    const remaining = await prisma.bill.count({
      where: { paymentQrKey: bill.paymentQrKey, id: { not: bill.id } },
    });
    if (remaining === 0) await deletePrivateFile(bill.paymentQrKey);
  }
  for (const p of bill.payments) {
    await deletePrivateFile(p.proofUrl);
  }

  await prisma.$transaction(async (tx) => {
    await tx.bill.delete({ where: { id: bill.id } });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "BILL_DELETED",
        entityType: "Bill",
        entityId: bill.id,
        previousValue: { billCode: bill.billCode, billingPeriod: bill.billingPeriod },
      },
    });
  });

  revalidatePath("/admin/billing");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/storage");
  revalidatePath("/tenant/current-bill");
}

export async function deletePaymentAction(paymentId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
  });
  if (!payment) throw new Error("Payment not found");

  await deletePrivateFile(payment.proofUrl);

  await prisma.$transaction(async (tx) => {
    await tx.payment.delete({ where: { id: payment.id } });
    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "PAYMENT_DELETED_FOR_SPACE",
        entityType: "Payment",
        entityId: payment.id,
        previousValue: {
          paymentCode: payment.paymentCode,
          amountPaise: payment.amountPaise,
          status: payment.status,
        },
      },
    });
  });

  revalidatePath("/admin/payments");
  revalidatePath("/admin/receipts");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/storage");
}

export async function deleteComplaintAction(complaintId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.complaint.delete({ where: { id: complaintId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "COMPLAINT_DELETED",
    entityType: "Complaint",
    entityId: complaintId,
  });
  revalidatePath("/admin/complaints");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/storage");
}

export async function deleteAnnouncementAction(announcementId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.announcement.delete({ where: { id: announcementId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "ANNOUNCEMENT_DELETED",
    entityType: "Announcement",
    entityId: announcementId,
  });
  revalidatePath("/admin/announcements");
  revalidatePath("/tenant/notices");
  revalidatePath("/admin/storage");
}

export async function deleteConversationAction(conversationId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.conversation.delete({ where: { id: conversationId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "CONVERSATION_DELETED",
    entityType: "Conversation",
    entityId: conversationId,
  });
  revalidatePath("/admin/messages");
  revalidatePath("/tenant/messages");
  revalidatePath("/admin/storage");
}

export async function deleteEnquiryAction(enquiryId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.enquiry.delete({ where: { id: enquiryId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "ENQUIRY_DELETED",
    entityType: "Enquiry",
    entityId: enquiryId,
  });
  revalidatePath("/admin/messages");
  revalidatePath("/admin/storage");
}

export async function approveEnquiryAction(enquiryId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: { room: true },
  });
  if (!enquiry) throw new Error("Enquiry not found");

  await prisma.$transaction(async (tx) => {
    await tx.enquiry.update({
      where: { id: enquiry.id },
      data: { status: "SCHEDULED" },
    });

    if (enquiry.roomId && enquiry.room && enquiry.room.status === "VACANT") {
      await tx.room.update({
        where: { id: enquiry.roomId },
        data: {
          status: "RESERVED",
          isPubliclyAvailable: false,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "ENQUIRY_APPROVED_ROOM_PENDING",
        entityType: "Enquiry",
        entityId: enquiry.id,
        newValue: { roomId: enquiry.roomId, status: "RESERVED" },
      },
    });
  });

  revalidatePath("/admin/messages");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/buildings");
  revalidatePath("/admin/tenants/new");
  revalidatePath("/available-rooms");
  revalidatePath("/");
}

export async function rejectEnquiryAction(enquiryId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: { room: true },
  });
  if (!enquiry) throw new Error("Enquiry not found");

  await prisma.$transaction(async (tx) => {
    await tx.enquiry.update({
      where: { id: enquiry.id },
      data: { status: "CLOSED" },
    });

    if (enquiry.roomId && enquiry.room && enquiry.room.status === "RESERVED") {
      await tx.room.update({
        where: { id: enquiry.roomId },
        data: {
          status: "VACANT",
          isPubliclyAvailable: true,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "ENQUIRY_REJECTED",
        entityType: "Enquiry",
        entityId: enquiry.id,
      },
    });
  });

  revalidatePath("/admin/messages");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/buildings");
  revalidatePath("/admin/tenants/new");
  revalidatePath("/available-rooms");
  revalidatePath("/");
}

export async function deleteExpenseAction(expenseId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.expense.delete({ where: { id: expenseId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "EXPENSE_DELETED",
    entityType: "Expense",
    entityId: expenseId,
  });
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/storage");
}

export async function deleteDocumentAction(documentId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) return;
  await deletePrivateFile(doc.storageKey);
  await prisma.document.delete({ where: { id: documentId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "DOCUMENT_DELETED",
    entityType: "Document",
    entityId: documentId,
  });
  revalidatePath("/admin/documents");
  revalidatePath("/tenant/documents");
  revalidatePath("/admin/storage");
}

export async function deleteVisitorAction(visitorId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.visitor.delete({ where: { id: visitorId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "VISITOR_DELETED",
    entityType: "Visitor",
    entityId: visitorId,
  });
  revalidatePath("/admin/visitors");
  revalidatePath("/tenant/visitors");
  revalidatePath("/admin/storage");
}

export async function deleteReceiptAction(receiptId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const receipt = await prisma.receipt.findUnique({
    where: { id: receiptId },
    select: { id: true, pdfStorageKey: true },
  });
  if (!receipt) return;
  await deletePrivateFile(receipt.pdfStorageKey);
  await prisma.receipt.delete({ where: { id: receiptId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "RECEIPT_DELETED",
    entityType: "Receipt",
    entityId: receiptId,
  });
  revalidatePath("/admin/receipts");
  revalidatePath("/tenant/receipts");
  revalidatePath("/admin/storage");
}

export async function deleteLedgerEntryAction(entryId: string) {
  const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.financialLedger.delete({ where: { id: entryId } });
  await recordAuditLog({
    actorId: user.id,
    actorRole: user.role,
    action: "LEDGER_ENTRY_DELETED",
    entityType: "FinancialLedger",
    entityId: entryId,
  });
  revalidatePath("/admin/audit");
  revalidatePath("/admin/storage");
}

export async function enableUserPasswordResetAction(userId: string) {
  const admin = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
  if (!target) throw new Error("User not found");

  await prisma.user.update({
    where: { id: userId },
    data: { passwordResetAllowed: true },
  });

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.role,
    action: "ADMIN_ENABLED_PASSWORD_RESET",
    entityType: "User",
    entityId: target.id,
    newValue: { email: target.email, role: target.role },
  });

  revalidatePath("/admin/tenants");
  revalidatePath("/admin/staff");
}

export async function cancelUserPasswordResetAction(userId: string) {
  const admin = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordResetAllowed: false },
  });

  await recordAuditLog({
    actorId: admin.id,
    actorRole: admin.role,
    action: "ADMIN_CANCELLED_PASSWORD_RESET",
    entityType: "User",
    entityId: userId,
  });

  revalidatePath("/admin/tenants");
  revalidatePath("/admin/staff");
}

export async function updatePropertySettingsAction(formData: FormData) {
  const admin = await requireRoles(["SUPER_ADMIN", "ADMIN"]);

  const propertyProfile = {
    propertyName: String(formData.get("propertyName") ?? "Sky Building").trim(),
    ownerName: String(formData.get("ownerName") ?? "").trim(),
    primaryPhone: String(formData.get("primaryPhone") ?? "").trim(),
    alternatePhone: String(formData.get("alternatePhone") ?? "").trim(),
    contactEmail: String(formData.get("contactEmail") ?? "").trim(),
    address: String(formData.get("address") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
  };

  const prefs = {
    currency: "INR",
    timezone: "Asia/Kolkata",
    defaultDueDay: Math.max(1, Math.min(28, Number(formData.get("defaultDueDay") ?? 5))),
    allowPartialPayments: formData.get("allowPartialPayments") === "on",
  };

  await prisma.$transaction(async (tx) => {
    await tx.systemSetting.upsert({
      where: { key: "property_profile" },
      create: {
        key: "property_profile",
        value: propertyProfile,
        isSecret: false,
        updatedById: admin.id,
      },
      update: {
        value: propertyProfile,
        updatedById: admin.id,
      },
    });

    await tx.systemSetting.upsert({
      where: { key: "building_preferences" },
      create: {
        key: "building_preferences",
        value: prefs,
        isSecret: false,
        updatedById: admin.id,
      },
      update: {
        value: prefs,
        updatedById: admin.id,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        actorRole: admin.role,
        action: "PROPERTY_SETTINGS_UPDATED",
        entityType: "SystemSetting",
        newValue: { propertyName: propertyProfile.propertyName, primaryPhone: propertyProfile.primaryPhone },
      },
    });
  });

  revalidatePath("/admin/settings");
  revalidatePath("/");
  revalidatePath("/contact");
  revalidatePath("/building");
}
