import fs from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import { getEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { generateReceiptPDF } from "@/services/receipt.service";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
}

let cachedZohoTransporter: Transporter | null = null;

function getZohoTransporter(): Transporter {
  if (!cachedZohoTransporter) {
    const env = getEnv();
    cachedZohoTransporter = nodemailer.createTransport({
      host: env.ZOHO_SMTP_HOST,
      port: env.ZOHO_SMTP_PORT,
      secure: env.ZOHO_SMTP_PORT === 465,
      pool: true,
      maxConnections: 3,
      connectionTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: env.ZOHO_SMTP_USER,
        pass: env.ZOHO_SMTP_PASS,
      },
    });
  }
  return cachedZohoTransporter;
}

export async function sendEmail(payload: EmailPayload): Promise<{
  delivered: boolean;
  provider: "local" | "zoho" | "resend";
  previewPath?: string;
}> {
  const env = getEnv();

  if (env.EMAIL_PROVIDER === "zoho" && env.ZOHO_SMTP_USER && env.ZOHO_SMTP_PASS) {
    const transporter = getZohoTransporter();

    await transporter.sendMail({
      from: env.EMAIL_FROM || env.ZOHO_SMTP_USER,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      attachments: payload.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
        contentType: a.contentType ?? "application/pdf",
      })),
    });

    return { delivered: true, provider: "zoho" };
  }

  if (env.EMAIL_PROVIDER === "resend" && env.RESEND_API_KEY) {
    const resend = new Resend(env.RESEND_API_KEY);
    await resend.emails.send({
      from: env.EMAIL_FROM,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      attachments: payload.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
      })),
    });
    return { delivered: true, provider: "resend" };
  }

  // Local development preview logger (never fails when SMTP credentials are absent)
  const dir = path.resolve(process.cwd(), ".local-emails");
  await fs.mkdir(dir, { recursive: true });
  const fileName = `${Date.now()}_${payload.to.replace(/[^a-zA-Z0-9._-]/g, "_")}.json`;
  const fullPath = path.join(dir, fileName);
  await fs.writeFile(
    fullPath,
    JSON.stringify(
      {
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        attachmentNames: payload.attachments?.map((a) => a.filename) ?? [],
        sentAt: new Date().toISOString(),
        mode: "LOCAL_PREVIEW",
      },
      null,
      2
    ),
    "utf8"
  );
  console.log(`[email:local] Preview saved for ${payload.to}: ${payload.subject}`);
  return { delivered: true, provider: "local", previewPath: fullPath };
}

export async function sendReceiptEmail(receiptId: string) {
  const receipt = await prisma.receipt.findUnique({
    where: { id: receiptId },
    include: {
      tenant: true,
      payment: true,
      bill: { include: { room: true } },
    },
  });

  if (!receipt || !receipt.tenant.email) {
    return { delivered: false, reason: "Missing receipt or tenant email" };
  }

  const pdfBuffer = await generateReceiptPDF(receipt.id);
  const amountText = formatINR(receipt.amountPaise);
  const roomText = receipt.bill?.room?.roomNumber ?? "N/A";
  const periodText = receipt.bill?.billingPeriod ?? "N/A";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0F172A;">
      <div style="background: #020617; padding: 20px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="color: #00BFFF; margin: 0;">SKY BUILDING</h2>
        <p style="color: #94A3B8; margin: 4px 0 0; font-size: 12px;">Smart Living. Smarter Management.</p>
      </div>
      <div style="border: 1px solid #E2E8F0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
        <p>Dear <strong>${receipt.tenant.fullName}</strong>,</p>
        <p>Your payment has been verified by the owner and your official receipt has been generated.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #64748B;">Receipt Number</td><td style="padding: 6px 0; font-weight: bold;">${receipt.receiptCode}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748B;">Room</td><td style="padding: 6px 0;">${roomText}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748B;">Billing Period</td><td style="padding: 6px 0;">${periodText}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748B;">Amount Paid</td><td style="padding: 6px 0; font-weight: bold; color: #16A34A;">${amountText}</td></tr>
          <tr><td style="padding: 6px 0; color: #64748B;">Method</td><td style="padding: 6px 0;">${receipt.payment.method}</td></tr>
        </table>
        <p style="font-size: 13px; color: #475569;">Your official PDF receipt is attached to this email.</p>
      </div>
    </div>
  `;

  return sendEmail({
    to: receipt.tenant.email,
    subject: `Payment Receipt ${receipt.receiptCode} — Sky Building (${amountText})`,
    html,
    attachments: [
      {
        filename: `${receipt.receiptCode}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
}
