"use server";

import { revalidatePath } from "next/cache";
import { ComplaintCategory, ComplaintPriority } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRoles } from "@/lib/auth";
import { nextSequenceCode } from "@/lib/sequence";

export async function sendTenantMessageAction(formData: FormData) {
  const user = await requireRoles(["TENANT"]);
  if (!user.tenantId) throw new Error("Tenant profile not found");
  const body = String(formData.get("body")).trim();
  if (!body) return;

  await prisma.$transaction(async (tx) => {
    let conv = await tx.conversation.findFirst({
      where: { tenantId: user.tenantId! },
    });
    if (!conv) {
      conv = await tx.conversation.create({
        data: { tenantId: user.tenantId!, subject: "Resident Support" },
      });
    }
    await tx.message.create({
      data: {
        conversationId: conv.id,
        senderId: user.id,
        body,
      },
    });
    await tx.conversation.update({
      where: { id: conv.id },
      data: { lastMessageAt: new Date() },
    });
  });

  revalidatePath("/tenant/messages");
  revalidatePath("/admin/messages");
}

export async function createComplaintAction(formData: FormData) {
  const user = await requireRoles(["TENANT"]);
  if (!user.tenantId) throw new Error("Tenant profile not found");

  const tenancy = await prisma.tenancy.findFirst({
    where: { tenantId: user.tenantId, status: "ACTIVE" },
  });
  if (!tenancy) throw new Error("No active tenancy found");

  const category = String(formData.get("category") ?? "OTHER") as ComplaintCategory;
  const priority = String(formData.get("priority") ?? "MEDIUM") as ComplaintPriority;
  const title = String(formData.get("title")).trim();
  const description = String(formData.get("description")).trim();

  await prisma.$transaction(async (tx) => {
    const ticketCode = await nextSequenceCode(tx, "SB-CMP");
    await tx.complaint.create({
      data: {
        ticketCode,
        tenantId: user.tenantId!,
        roomId: tenancy.roomId,
        buildingId: tenancy.buildingId,
        category,
        priority,
        title,
        description,
        attachments: [],
        status: "OPEN",
      },
    });
  });

  revalidatePath("/tenant/complaints");
  revalidatePath("/admin/complaints");
}

export async function createVisitorAction(formData: FormData) {
  const user = await requireRoles(["TENANT"]);
  if (!user.tenantId) throw new Error("Tenant profile not found");

  const tenancy = await prisma.tenancy.findFirst({
    where: { tenantId: user.tenantId, status: "ACTIVE" },
  });
  if (!tenancy) throw new Error("No active tenancy found");

  const visitorName = String(formData.get("visitorName")).trim();
  const visitDate = new Date(String(formData.get("visitDate")));
  const expectedTime = String(formData.get("expectedTime")).trim();
  const purpose = String(formData.get("purpose")).trim();
  const vehicleNumber = String(formData.get("vehicleNumber") ?? "").trim();

  await prisma.visitor.create({
    data: {
      visitorName,
      tenantId: user.tenantId,
      roomId: tenancy.roomId,
      visitDate,
      expectedTime,
      purpose,
      vehicleNumber: vehicleNumber || null,
    },
  });

  revalidatePath("/tenant/visitors");
  revalidatePath("/admin/visitors");
}
