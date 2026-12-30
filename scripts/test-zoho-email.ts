import PDFDocument from "pdfkit";
import { sendEmail } from "../services/email.service";
import { getEnv } from "../lib/env";

async function main() {
  const env = getEnv();
  console.log("[test-zoho] Config:", {
    EMAIL_PROVIDER: env.EMAIL_PROVIDER,
    EMAIL_FROM: env.EMAIL_FROM,
    ZOHO_SMTP_HOST: env.ZOHO_SMTP_HOST,
    ZOHO_SMTP_PORT: env.ZOHO_SMTP_PORT,
    ZOHO_SMTP_USER: env.ZOHO_SMTP_USER,
    HAS_PASS: Boolean(env.ZOHO_SMTP_PASS),
  });

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.rect(0, 0, doc.page.width, 96).fill("#020617");
    doc.fillColor("#00BFFF").fontSize(22).font("Helvetica-Bold").text("SKY BUILDING", 48, 28);
    doc.fillColor("#94A3B8").fontSize(10).font("Helvetica").text("Smart Living. Smarter Management.", 48, 55);
    doc.fillColor("#F8FAFC").fontSize(14).font("Helvetica-Bold").text("TEST RECEIPT", 380, 34, { align: "right" });

    doc.fillColor("#0F172A").fontSize(14).font("Helvetica-Bold").text("Payment Receipt (Zoho SMTP Test)", 48, 128);
    doc.fontSize(11).font("Helvetica").text("Receipt No: SB-RCP-TEST-00001", 48, 158);
    doc.text("Recipient: akashsingh404x@gmail.com", 48, 178);
    doc.text("Amount: INR 1,000.00 (Test Only — not recorded in database)", 48, 198);
    doc.text("Status: VERIFIED (SMTP Live Test)", 48, 218);
    doc.text(`Sent At: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`, 48, 238);

    doc.fillColor("#64748B").fontSize(9).text(
      "This is a test email generated to verify Zoho Mail SMTP delivery for Sky Building.",
      48,
      290
    );
    doc.end();
  });

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #0F172A;">
      <div style="background: #020617; padding: 20px 24px; border-radius: 8px 8px 0 0;">
        <h2 style="color: #00BFFF; margin: 0;">SKY BUILDING</h2>
        <p style="color: #94A3B8; margin: 4px 0 0; font-size: 12px;">Smart Living. Smarter Management.</p>
      </div>
      <div style="border: 1px solid #E2E8F0; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
        <p>Hello <strong>Akash</strong>,</p>
        <p>This is a <strong>test payment receipt</strong> sent via your <strong>Zoho Mail SMTP</strong> configuration.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 6px 0; color: #64748B;">Receipt Number</td><td style="padding: 6px 0; font-weight: bold;">SB-RCP-TEST-00001</td></tr>
          <tr><td style="padding: 6px 0; color: #64748B;">Amount</td><td style="padding: 6px 0; font-weight: bold; color: #16A34A;">INR 1,000.00 (Test)</td></tr>
          <tr><td style="padding: 6px 0; color: #64748B;">Provider</td><td style="padding: 6px 0;">${env.EMAIL_PROVIDER}</td></tr>
        </table>
        <p style="font-size: 13px; color: #475569;">The PDF receipt <strong>SB-RCP-TEST-00001.pdf</strong> is attached to this email.</p>
      </div>
    </div>
  `;

  const result = await sendEmail({
    to: "akashsingh404x@gmail.com",
    subject: "Sky Building — Zoho Mail Receipt Test (SB-RCP-TEST-00001)",
    html,
    attachments: [
      {
        filename: "SB-RCP-TEST-00001.pdf",
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });

  console.log("[test-zoho] RESULT:", JSON.stringify(result));
}

main().catch((err) => {
  console.error("[test-zoho] FAILED:", err);
  process.exit(1);
});
