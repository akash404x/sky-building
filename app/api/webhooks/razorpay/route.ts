import { NextRequest, NextResponse } from "next/server";
import { processRazorpayWebhook } from "@/services/payment.service";

export async function POST(req: NextRequest) {
  try {
    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
    }
    const rawBody = await req.text();
    const result = await processRazorpayWebhook(rawBody, signature);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
