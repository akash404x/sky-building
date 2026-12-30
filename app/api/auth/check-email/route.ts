import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? "local";
    const limit = checkRateLimit(`check-email:${ip}`, 30, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait a minute." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please enter a valid email address" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        isActive: true,
        passwordResetAllowed: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "No active account found for this email address." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      exists: true,
      email: user.email,
      requiresPasswordReset: user.passwordResetAllowed,
    });
  } catch (err) {
    console.error("[auth/check-email]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
