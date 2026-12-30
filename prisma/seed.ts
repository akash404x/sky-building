import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seed script refuses to run in production!");
  }

  console.log("[seed] Clearing existing local demo data...");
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

  const adminHash = await bcrypt.hash("Admin@123", 10);
  const tenantHash = await bcrypt.hash("Tenant@123", 10);
  const staffHash = await bcrypt.hash("Staff@123", 10);

  // 1. Users
  const adminUser = await prisma.user.create({
    data: {
      email: "admin@skybuilding.local",
      passwordHash: adminHash,
      fullName: "Property Owner (Demo Admin)",
      mobile: "+91 98000 00001",
      role: "SUPER_ADMIN",
    },
  });

  const staffUser = await prisma.user.create({
    data: {
      email: "staff@skybuilding.local",
      passwordHash: staffHash,
      fullName: "Ramesh Kumar (Demo Staff)",
      mobile: "+91 98000 00002",
      role: "STAFF",
    },
  });

  // 2. Building
  const building = await prisma.building.create({
    data: {
      code: "SB-B-001",
      name: "Sky Building",
      address: "Plot 12, Sector 4 (Configure Real Address in Admin Settings)",
      city: "New Delhi",
      state: "Delhi",
      postalCode: "110001",
      ownerName: "Sky Building Owner (Editable in Settings)",
      contactNumber: "+91 98000 00001",
      email: "owner@skybuilding.local",
      description:
        "Modern private residential rental building with individual room electricity sub-meters, 24/7 water supply, CCTV security, and high-speed Wi-Fi.",
      facilities: [
        "24/7 Water Supply",
        "Individual Sub-Meters",
        "CCTV Surveillance",
        "High-Speed Wi-Fi",
        "Power Backup (Common Areas)",
        "Two-Wheeler Parking",
      ],
      photos: [],
      totalFloors: 3,
      status: "ACTIVE",
      notes: "Sample demo building configuration.",
    },
  });

  await prisma.staffProfile.create({
    data: {
      userId: staffUser.id,
      staffCode: "SB-S-00001",
      designation: "Building Caretaker & Meter Reader",
      assignedBuildingId: building.id,
      canEnterReadings: true,
      canManageMaintenance: true,
      canViewFinancials: false,
    },
  });

  // 3. Floors
  const floors = await Promise.all([
    prisma.floor.create({
      data: {
        buildingId: building.id,
        floorNumber: 0,
        name: "Ground Floor",
        description: "Easy-access ground floor rooms and parking entrance",
      },
    }),
    prisma.floor.create({
      data: {
        buildingId: building.id,
        floorNumber: 1,
        name: "First Floor",
        description: "Quiet residential studio rooms",
      },
    }),
    prisma.floor.create({
      data: {
        buildingId: building.id,
        floorNumber: 2,
        name: "Second Floor",
        description: "Bright top-floor rooms with terrace access",
      },
    }),
  ]);

  // 4. 12 Rooms (10 occupied, 2 vacant)
  const roomSpecs = [
    { num: "G01", floorIdx: 0, type: "Single Studio", rent: 380000, dep: 760000, vacant: false, col: 1 },
    { num: "G02", floorIdx: 0, type: "Single Studio", rent: 380000, dep: 760000, vacant: false, col: 2 },
    { num: "G03", floorIdx: 0, type: "Deluxe Studio", rent: 450000, dep: 900000, vacant: false, col: 3 },
    { num: "G04", floorIdx: 0, type: "Deluxe Studio", rent: 450000, dep: 900000, vacant: false, col: 4 },
    { num: "F01", floorIdx: 1, type: "Standard Room", rent: 400000, dep: 800000, vacant: false, col: 1 },
    { num: "F02", floorIdx: 1, type: "Standard Room", rent: 420000, dep: 840000, vacant: false, col: 2 },
    { num: "F03", floorIdx: 1, type: "Deluxe Studio", rent: 480000, dep: 960000, vacant: false, col: 3 },
    { num: "F04", floorIdx: 1, type: "Deluxe Studio", rent: 480000, dep: 960000, vacant: false, col: 4 },
    { num: "S01", floorIdx: 2, type: "Terrace Studio", rent: 500000, dep: 1000000, vacant: false, col: 1 },
    { num: "S02", floorIdx: 2, type: "Terrace Studio", rent: 500000, dep: 1000000, vacant: false, col: 2 },
    { num: "S03", floorIdx: 2, type: "Standard Room", rent: 420000, dep: 840000, vacant: true, col: 3 },
    { num: "S04", floorIdx: 2, type: "Deluxe Studio", rent: 520000, dep: 1040000, vacant: true, col: 4 },
  ];

  const rooms = [];
  const meters = [];
  for (let i = 0; i < roomSpecs.length; i++) {
    const spec = roomSpecs[i];
    const room = await prisma.room.create({
      data: {
        roomCode: `SB-R-${String(i + 1).padStart(5, "0")}`,
        buildingId: building.id,
        floorId: floors[spec.floorIdx].id,
        roomNumber: spec.num,
        roomType: spec.type,
        monthlyRentPaise: spec.rent,
        securityDepositPaise: spec.dep,
        electricityRatePaise: 800,
        roomSizeSqFt: spec.type.includes("Deluxe") || spec.type.includes("Terrace") ? 240 : 180,
        facilities: ["Attached Washroom", "Sub-Meter", "Ceiling Fan", "LED Lighting", "Wi-Fi"],
        description: `${spec.type} on ${floors[spec.floorIdx].name} with dedicated electricity sub-meter.`,
        photos: [],
        status: spec.vacant ? "VACANT" : "OCCUPIED",
        isPubliclyAvailable: spec.vacant,
        gridRow: 1,
        gridCol: spec.col,
      },
    });
    rooms.push(room);

    const meter = await prisma.meter.create({
      data: {
        meterCode: `SB-M-${String(i + 1).padStart(5, "0")}`,
        meterNumber: `MTR-${spec.num}`,
        buildingId: building.id,
        roomId: room.id,
        meterType: "INDIVIDUAL",
        initialReading: spec.num === "F01" ? 1250 : 1000 + i * 50,
        currentReading: spec.num === "F01" ? 1310 : 1055 + i * 50,
        ratePaise: 800,
        status: "ACTIVE",
      },
    });
    meters.push(meter);
  }

  // 5. Tenants (10 active tenants)
  const demoTenantNames = [
    "Aarav Sharma (Demo)",
    "Priya Verma (Demo)",
    "Rohan Mehta (Demo)",
    "Sneha Nair (Demo)",
    "Demo Tenant A", // Room F01 (index 4)
    "Vikram Joshi (Demo)",
    "Ananya Das (Demo)",
    "Karan Malhotra (Demo)",
    "Neha Gupta (Demo)",
    "Arjun Reddy (Demo)",
  ];

  const now = new Date();
  const currentPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevPeriod = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;

  const cycle = await prisma.billingCycle.create({
    data: {
      buildingId: building.id,
      billingPeriod: currentPeriod,
      status: "PUBLISHED",
      publishedAt: now,
      generatedById: adminUser.id,
    },
  });

  let billCounter = 1;
  let payCounter = 1;
  let rcpCounter = 1;
  let depCounter = 1;
  let ledCounter = 1;
  let rdCounter = 1;

  const year = now.getFullYear();
  let demoTenantAId = "";
  let demoRoomF01Id = "";

  for (let i = 0; i < 10; i++) {
    const isTenantA = i === 4; // Room F01
    const email = isTenantA
      ? "tenant.a@skybuilding.local"
      : `tenant${i + 1}@skybuilding.local`;

    const tUser = await prisma.user.create({
      data: {
        email,
        passwordHash: tenantHash,
        fullName: demoTenantNames[i],
        mobile: `+91 98100 000${String(i + 10).padStart(2, "0")}`,
        role: "TENANT",
      },
    });

    const tenant = await prisma.tenant.create({
      data: {
        tenantCode: `SB-T-${String(i + 1).padStart(5, "0")}`,
        userId: tUser.id,
        fullName: demoTenantNames[i],
        mobile: `+91 98100 000${String(i + 10).padStart(2, "0")}`,
        email,
        permanentAddress: "Sample Demo Address, India",
        emergencyContactName: "Family Contact (Demo)",
        emergencyContactPhone: "+91 98100 99999",
        occupation: isTenantA ? "Software Engineer" : "Working Professional",
        status: "ACTIVE",
        notes: isTenantA ? "Deterministic Acceptance Scenario Tenant (Room F01)" : "Sample demo tenant",
      },
    });

    const room = rooms[i];
    const meter = meters[i];

    if (isTenantA) {
      demoTenantAId = tenant.id;
      demoRoomF01Id = room.id;
    }

    const tenancy = await prisma.tenancy.create({
      data: {
        tenantId: tenant.id,
        roomId: room.id,
        buildingId: building.id,
        monthlyRentPaise: room.monthlyRentPaise,
        electricityRatePaise: room.electricityRatePaise,
        depositExpectedPaise: room.securityDepositPaise,
        joiningDate: new Date(year, 0, 1),
        agreementStartDate: new Date(year, 0, 1),
        agreementEndDate: new Date(year, 11, 31),
        dueDayOfMonth: 5,
        occupantCount: 1,
        status: "ACTIVE",
        onboardingCompleted: true,
      },
    });

    // Security deposit
    const dep = await prisma.securityDeposit.create({
      data: {
        depositCode: `SB-DEP-${String(depCounter++).padStart(5, "0")}`,
        tenancyId: tenancy.id,
        tenantId: tenant.id,
        roomId: room.id,
        amountPaise: room.securityDepositPaise,
        heldAmountPaise: room.securityDepositPaise,
        receivedDate: new Date(year, 0, 1),
        paymentMethod: "BANK_TRANSFER",
        status: "HELD",
        notes: "Initial security deposit (Demo)",
      },
    });
    await prisma.depositTransaction.create({
      data: {
        depositId: dep.id,
        type: "RECEIVED",
        amountPaise: room.securityDepositPaise,
        description: "Security deposit received at onboarding",
        approvedById: adminUser.id,
      },
    });

    // Meter reading for currentPeriod
    const prevReading = isTenantA ? 1250 : meter.initialReading;
    const currReading = isTenantA ? 1310 : meter.currentReading;
    const consumed = currReading - prevReading;
    const elecAmount = consumed * 800;

    const reading = await prisma.meterReading.create({
      data: {
        readingCode: `SB-RD-${String(rdCounter++).padStart(5, "0")}`,
        meterId: meter.id,
        billingPeriod: currentPeriod,
        previousReading: prevReading,
        currentReading: currReading,
        consumedUnits: consumed,
        rateSnapshotPaise: 800,
        amountPaise: elecAmount,
        enteredById: staffUser.id,
        approvedById: adminUser.id,
        approvalStatus: "APPROVED",
      },
    });

    if (isTenantA) {
      // Previous bill with ₹200 unpaid balance so previousOutstandingPaise = 20000
      const prevBill = await prisma.bill.create({
        data: {
          billCode: `SB-BILL-${year}-${String(billCounter++).padStart(5, "0")}`,
          tenancyId: tenancy.id,
          tenantId: tenant.id,
          roomId: room.id,
          buildingId: building.id,
          billingPeriod: prevPeriod,
          fixedRentPaise: 400000,
          electricityChargesPaise: 40000,
          previousOutstandingPaise: 0,
          currentBillPaise: 440000,
          totalPayablePaise: 440000,
          paidAmountPaise: 420000,
          balancePaise: 20000,
          dueDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 5),
          status: "PARTIALLY_PAID",
          publishedAt: prevDate,
        },
      });

      const prevPay = await prisma.payment.create({
        data: {
          paymentCode: `SB-PAY-${String(payCounter++).padStart(5, "0")}`,
          tenantId: tenant.id,
          tenancyId: tenancy.id,
          billId: prevBill.id,
          amountPaise: 420000,
          allocatedAmountPaise: 420000,
          paymentDate: new Date(prevDate.getFullYear(), prevDate.getMonth(), 4),
          method: "UPI",
          status: "CAPTURED",
          referenceNumber: "UPI-DEMO-F01-PREV",
          recordedById: adminUser.id,
          verifiedById: adminUser.id,
          isDemo: true,
        },
      });

      await prisma.paymentAllocation.create({
        data: { paymentId: prevPay.id, billId: prevBill.id, amountPaise: 420000 },
      });

      await prisma.receipt.create({
        data: {
          receiptCode: `SB-RCP-${year}-${String(rcpCounter++).padStart(5, "0")}`,
          paymentId: prevPay.id,
          tenantId: tenant.id,
          billId: prevBill.id,
          verificationToken: crypto.randomBytes(16).toString("hex"),
          amountPaise: 420000,
        },
      });

      // Current bill for Demo Tenant A: ₹4,000 + ₹480 + ₹200 = ₹4,680 (UNPAID)
      const currTotal = 400000 + 48000 + 20000;
      const currBill = await prisma.bill.create({
        data: {
          billCode: `SB-BILL-${year}-${String(billCounter++).padStart(5, "0")}`,
          billingCycleId: cycle.id,
          tenancyId: tenancy.id,
          tenantId: tenant.id,
          roomId: room.id,
          buildingId: building.id,
          billingPeriod: currentPeriod,
          fixedRentPaise: 400000,
          electricityChargesPaise: 48000,
          previousOutstandingPaise: 20000,
          currentBillPaise: 448000,
          totalPayablePaise: currTotal,
          paidAmountPaise: 0,
          balancePaise: currTotal,
          dueDate: new Date(now.getFullYear(), now.getMonth(), 28),
          status: "UNPAID",
          publishedAt: now,
          items: {
            create: [
              {
                itemType: "RENT",
                description: `Monthly Room Rent (F01) - ${currentPeriod}`,
                quantity: 1,
                unitPricePaise: 400000,
                amountPaise: 400000,
              },
              {
                itemType: "ELECTRICITY",
                description: `Electricity (60 units @ ₹8.00/unit)`,
                quantity: 60,
                unitPricePaise: 800,
                amountPaise: 48000,
                meterReadingId: reading.id,
              },
            ],
          },
        },
      });

      await prisma.financialLedger.create({
        data: {
          entryCode: `SB-LED-${String(ledCounter++).padStart(5, "0")}`,
          buildingId: building.id,
          tenantId: tenant.id,
          billId: currBill.id,
          entryType: "RENT_BILLED",
          amountPaise: 400000,
          direction: "DEBIT",
          actorId: adminUser.id,
          referenceId: currBill.billCode,
          reason: `Demo Tenant A Rent (${currentPeriod})`,
        },
      });
    } else {
      // Other tenants: mix of PAID, UNPAID, OVERDUE
      const total = room.monthlyRentPaise + elecAmount;
      const isPaid = i % 2 === 0;
      const isOverdue = !isPaid && i === 1;
      const bill = await prisma.bill.create({
        data: {
          billCode: `SB-BILL-${year}-${String(billCounter++).padStart(5, "0")}`,
          billingCycleId: cycle.id,
          tenancyId: tenancy.id,
          tenantId: tenant.id,
          roomId: room.id,
          buildingId: building.id,
          billingPeriod: currentPeriod,
          fixedRentPaise: room.monthlyRentPaise,
          electricityChargesPaise: elecAmount,
          previousOutstandingPaise: 0,
          currentBillPaise: total,
          totalPayablePaise: total,
          paidAmountPaise: isPaid ? total : 0,
          balancePaise: isPaid ? 0 : total,
          dueDate: isOverdue
            ? new Date(now.getFullYear(), now.getMonth(), 1)
            : new Date(now.getFullYear(), now.getMonth(), 28),
          status: isPaid ? "PAID" : isOverdue ? "OVERDUE" : "UNPAID",
          publishedAt: now,
          items: {
            create: [
              {
                itemType: "RENT",
                description: `Monthly Room Rent (${room.roomNumber}) - ${currentPeriod}`,
                quantity: 1,
                unitPricePaise: room.monthlyRentPaise,
                amountPaise: room.monthlyRentPaise,
              },
              {
                itemType: "ELECTRICITY",
                description: `Electricity (${consumed} units @ ₹8.00/unit)`,
                quantity: consumed,
                unitPricePaise: 800,
                amountPaise: elecAmount,
                meterReadingId: reading.id,
              },
            ],
          },
        },
      });

      if (isPaid) {
        const pay = await prisma.payment.create({
          data: {
            paymentCode: `SB-PAY-${String(payCounter++).padStart(5, "0")}`,
            tenantId: tenant.id,
            tenancyId: tenancy.id,
            billId: bill.id,
            amountPaise: total,
            allocatedAmountPaise: total,
            method: "UPI",
            status: "CAPTURED",
            referenceNumber: `UPI-DEMO-${room.roomNumber}`,
            recordedById: adminUser.id,
            verifiedById: adminUser.id,
            isDemo: true,
          },
        });
        await prisma.paymentAllocation.create({
          data: { paymentId: pay.id, billId: bill.id, amountPaise: total },
        });
        await prisma.receipt.create({
          data: {
            receiptCode: `SB-RCP-${year}-${String(rcpCounter++).padStart(5, "0")}`,
            paymentId: pay.id,
            tenantId: tenant.id,
            billId: bill.id,
            verificationToken: crypto.randomBytes(16).toString("hex"),
            amountPaise: total,
          },
        });
        await prisma.financialLedger.create({
          data: {
            entryCode: `SB-LED-${String(ledCounter++).padStart(5, "0")}`,
            buildingId: building.id,
            tenantId: tenant.id,
            billId: bill.id,
            paymentId: pay.id,
            entryType: "PAYMENT_RECEIVED",
            amountPaise: total,
            direction: "CREDIT",
            actorId: adminUser.id,
            referenceId: pay.paymentCode,
            reason: `Rent + Electricity payment (${room.roomNumber})`,
          },
        });
      }
    }
  }

  // 6. Expenses
  await prisma.expense.createMany({
    data: [
      {
        expenseCode: "SB-EXP-00001",
        buildingId: building.id,
        category: "WATER",
        amountPaise: 320000,
        expenseDate: new Date(now.getFullYear(), now.getMonth(), 3),
        description: "Municipal water & tanker top-up",
        vendor: "Metro Water Supply",
        paymentMethod: "UPI",
        recordedById: adminUser.id,
      },
      {
        expenseCode: "SB-EXP-00002",
        buildingId: building.id,
        category: "CLEANING",
        amountPaise: 450000,
        expenseDate: new Date(now.getFullYear(), now.getMonth(), 5),
        description: "Common area & staircase monthly cleaning",
        vendor: "CleanCare Services",
        paymentMethod: "BANK_TRANSFER",
        recordedById: adminUser.id,
      },
      {
        expenseCode: "SB-EXP-00003",
        buildingId: building.id,
        category: "ELECTRICAL_REPAIRS",
        amountPaise: 185000,
        expenseDate: new Date(now.getFullYear(), now.getMonth(), 8),
        description: "Corridor LED fixture replacement",
        vendor: "Bright Sparks Electricals",
        paymentMethod: "CASH",
        recordedById: adminUser.id,
      },
    ],
  });

  // 7. Complaint, Message, Announcement, Calendar
  await prisma.complaint.create({
    data: {
      ticketCode: "SB-CMP-00001",
      tenantId: demoTenantAId,
      roomId: demoRoomF01Id,
      buildingId: building.id,
      category: "PLUMBING",
      title: "Washroom tap slow drip (Demo)",
      description: "The washroom sink tap has a minor slow drip since yesterday morning.",
      priority: "MEDIUM",
      status: "OPEN",
      attachments: [],
    },
  });

  const conv = await prisma.conversation.create({
    data: {
      tenantId: demoTenantAId,
      subject: "Welcome to Sky Building",
    },
  });
  await prisma.message.create({
    data: {
      conversationId: conv.id,
      senderId: adminUser.id,
      body: "Welcome to Sky Building! Your Room F01 portal is active. Feel free to message here anytime.",
    },
  });

  await prisma.announcement.create({
    data: {
      buildingId: building.id,
      title: "Overhead Water Tank Cleaning Schedule (Demo)",
      description:
        "Routine water tank cleaning will be carried out this Sunday from 10:00 AM to 12:30 PM. Please store water accordingly.",
      category: "WATER",
      audience: "ALL",
      targetIds: [],
      isPinned: true,
      createdById: adminUser.id,
    },
  });

  await prisma.calendarEvent.create({
    data: {
      buildingId: building.id,
      title: "Monthly Rent Due Date",
      description: "Standard monthly rent due date for all active tenancies.",
      eventType: "RENT_DUE",
      eventDate: new Date(now.getFullYear(), now.getMonth(), 5),
      createdById: adminUser.id,
    },
  });

  // 8. Sequence counters synced above seeded counts
  await prisma.sequenceCounter.createMany({
    data: [
      { prefix: "SB-T", currentValue: 10 },
      { prefix: "SB-R", currentValue: 12 },
      { prefix: "SB-M", currentValue: 12 },
      { prefix: "SB-RD", currentValue: rdCounter - 1 },
      { prefix: `SB-BILL-${year}`, currentValue: billCounter - 1 },
      { prefix: "SB-PAY", currentValue: payCounter - 1 },
      { prefix: `SB-RCP-${year}`, currentValue: rcpCounter - 1 },
      { prefix: "SB-DEP", currentValue: depCounter - 1 },
      { prefix: "SB-EXP", currentValue: 3 },
      { prefix: "SB-LED", currentValue: ledCounter - 1 },
      { prefix: "SB-CMP", currentValue: 1 },
    ],
  });

  await prisma.systemSetting.create({
    data: {
      key: "building_preferences",
      value: {
        currency: "INR",
        timezone: "Asia/Kolkata",
        defaultDueDay: 5,
        defaultElectricityRatePaise: 800,
        allowPartialPayments: true,
        visitorModuleEnabled: true,
        staffModuleEnabled: true,
        publicWebsiteEnabled: true,
      },
      isSecret: false,
      updatedById: adminUser.id,
    },
  });

  console.log("[seed] Demo data seeded successfully!");
}

main()
  .catch((e) => {
    console.error("[seed] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
