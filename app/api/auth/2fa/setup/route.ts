import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { AuthError, requireRoles } from "@/lib/auth";
import { buildOtpAuthUri, generateBase32Secret } from "@/lib/totp";

export async function POST() {
  try {
    const user = await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const secret = generateBase32Secret(20);
    const otpauthUri = buildOtpAuthUri(user.email, secret);
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 220, margin: 1 });

    return NextResponse.json({
      secret,
      qrDataUrl,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to initialize 2FA setup" }, { status: 500 });
  }
}
