import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const enquirySchema = z.object({
  name: z.string().min(2).max(100),
  mobile: z.string().min(8).max(20),
  email: z.string().email().optional().or(z.literal("")),
  roomId: z.string().optional().or(z.literal("")),
  expectedMoveIn: z.string().optional().or(z.literal("")),
  occupantCount: z.coerce.number().int().min(1).max(10).default(1),
  message: z.string().max(1000).optional().default(""),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const limit = checkRateLimit(`enquiry:${ip}`, 5, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many enquiries submitted. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all required fields", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const enquiry = await prisma.enquiry.create({
      data: {
        name: data.name,
        mobile: data.mobile,
        email: data.email || null,
        roomId: data.roomId || null,
        expectedMoveIn: data.expectedMoveIn ? new Date(data.expectedMoveIn) : null,
        occupantCount: data.occupantCount,
        message: data.message,
      },
    });

    // Notify admins
    const admins = await prisma.user.findMany({
      where: { role: { in: ["SUPER_ADMIN", "ADMIN"] }, isActive: true },
      select: { id: true },
    });
    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: "SYSTEM_ALERT",
          title: `New Room Enquiry from ${data.name}`,
          body: `Mobile: ${data.mobile} • Occupants: ${data.occupantCount}`,
          linkUrl: "/admin/messages",
        })),
      });
    }

    return NextResponse.json({ ok: true, id: enquiry.id }, { status: 201 });
  } catch (err) {
    console.error("[api/enquiries]", err);
    return NextResponse.json({ error: "Failed to submit enquiry" }, { status: 500 });
  }
}
