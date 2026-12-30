import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminEmails = ["akashsingh404x@gmail.com", "cbsingh0081@gmail.com"];
  const tempPasswordHash = await bcrypt.hash("SkyAdmin@2026!", 12);

  for (const email of adminEmails) {
    await prisma.user.upsert({
      where: { email },
      update: {
        role: "SUPER_ADMIN",
        isActive: true,
      },
      create: {
        email,
        passwordHash: tempPasswordHash,
        fullName: email.split("@")[0],
        role: "SUPER_ADMIN",
        isActive: true,
        mustChangePassword: true,
        profileCompleted: true,
      },
    });
    console.log(`[init-admins] Configured SUPER_ADMIN: ${email}`);
  }

  // Ensure initial Sky Building & 3 floors exist so rooms can be added immediately
  const existingBuilding = await prisma.building.findFirst();
  if (!existingBuilding) {
    const building = await prisma.building.create({
      data: {
        code: "SB-B-001",
        name: "Sky Building",
        address: "Configure building address in Admin Settings",
        ownerName: "Sky Building Owner",
        contactNumber: "",
        email: "akashsingh404x@gmail.com",
        totalFloors: 3,
        status: "ACTIVE",
        facilities: ["24/7 Water Supply", "Individual Sub-Meters", "CCTV Surveillance", "Wi-Fi"],
        photos: [],
      },
    });

    await prisma.floor.createMany({
      data: [
        { buildingId: building.id, floorNumber: 0, name: "Ground Floor" },
        { buildingId: building.id, floorNumber: 1, name: "First Floor" },
        { buildingId: building.id, floorNumber: 2, name: "Second Floor" },
      ],
    });
    console.log("[init-admins] Created initial Sky Building & 3 floors.");
  }
}

main()
  .catch((e) => {
    console.error("[init-admins] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
