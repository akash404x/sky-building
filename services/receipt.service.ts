import PDFDocument from "pdfkit";
// @ts-expect-error pdfkit 0.21 exports registerStdFonts & standard-fonts not yet in @types/pdfkit 0.17
import { registerStdFonts } from "pdfkit";
// @ts-expect-error pdfkit 0.21 subpath export
import Helvetica from "pdfkit/standard-fonts/Helvetica";
// @ts-expect-error pdfkit 0.21 subpath export
import HelveticaBold from "pdfkit/standard-fonts/HelveticaBold";
import QRCode from "qrcode";

// Register standard fonts explicitly so pdfkit works in bundled Vercel serverless functions.
if (typeof registerStdFonts === "function") {
  registerStdFonts(Helvetica, HelveticaBold);
}
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";
import { formatDateIST } from "@/lib/utils";
import { uploadFile } from "@/lib/storage";

function formatMoneyPDF(paise: number): string {
  return `INR ${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getReceiptBaseUrl(): string {
  const configured = getEnv().NEXT_PUBLIC_APP_URL?.trim();
  if (configured && !configured.includes("localhost") && !configured.includes("127.0.0.1")) {
    return configured.replace(/\/$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.NODE_ENV === "production") {
    return "https://skybuilding.in";
  }
  return configured || "http://localhost:3000";
}

export async function generateReceiptPDF(receiptId: string): Promise<Buffer> {
  const receipt = await prisma.receipt.findUnique({
    where: { id: receiptId },
    include: {
      tenant: true,
      payment: true,
      bill: {
        include: {
          room: true,
          building: true,
        },
      },
    },
  });

  if (!receipt) {
    throw new Error("Receipt not found");
  }
  if (receipt.payment.status !== "CAPTURED") {
    throw new Error("Cannot issue official receipt for unconfirmed payment");
  }

  const building = receipt.bill?.building;
  const room = receipt.bill?.room;
  const verifyUrl = `${getReceiptBaseUrl()}/receipts/verify/${receipt.verificationToken}`;
  const qrBuffer = await QRCode.toBuffer(verifyUrl, {
    width: 110,
    margin: 1,
    color: { dark: "#0F172A", light: "#FFFFFF" },
  });

  const pdfBuffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // Header band
    doc.rect(0, 0, doc.page.width, 96).fill("#020617");
    doc.fillColor("#00BFFF").fontSize(22).font("Helvetica-Bold").text("SKY BUILDING", 48, 28);
    doc.fillColor("#94A3B8").fontSize(10).font("Helvetica").text("Smart Living. Smarter Management.", 48, 55);

    doc.fillColor("#F8FAFC").fontSize(14).font("Helvetica-Bold").text("PAYMENT RECEIPT", 380, 30, { align: "right" });
    doc.fillColor("#00E5FF").fontSize(11).font("Helvetica").text(receipt.receiptCode, 380, 50, { align: "right" });

    // Property & Receipt metadata
    let y = 120;
    doc.fillColor("#0F172A").fontSize(11).font("Helvetica-Bold").text(building?.name ?? "Sky Building", 48, y);
    doc.fillColor("#475569").fontSize(9).font("Helvetica");
    if (building?.address) doc.text(building.address, 48, y + 16, { width: 260 });
    if (building?.ownerName) doc.text(`Owner: ${building.ownerName}`, 48, y + 40);
    if (building?.contactNumber) doc.text(`Contact: ${building.contactNumber}`, 48, y + 53);

    doc.fillColor("#0F172A").fontSize(9).font("Helvetica-Bold").text("Receipt Date:", 360, y);
    doc.font("Helvetica").text(formatDateIST(receipt.issuedAt), 445, y);
    doc.font("Helvetica-Bold").text("Payment Method:", 360, y + 16);
    doc.font("Helvetica").text(receipt.payment.method, 445, y + 16);
    doc.font("Helvetica-Bold").text("Reference:", 360, y + 32);
    doc.font("Helvetica").text(
      receipt.payment.gatewayPaymentId ?? receipt.payment.referenceNumber ?? receipt.payment.paymentCode,
      445,
      y + 32,
      { width: 110 }
    );
    doc.font("Helvetica-Bold").text("Status:", 360, y + 48);
    doc.fillColor("#16A34A").font("Helvetica-Bold").text(receipt.isCancelled ? "CANCELLED" : "PAID", 445, y + 48);

    // Tenant Box
    y = 205;
    doc.roundedRect(48, y, doc.page.width - 96, 68, 6).fillAndStroke("#F8FAFC", "#E2E8F0");
    doc.fillColor("#64748B").fontSize(8).font("Helvetica-Bold").text("RECEIVED FROM", 62, y + 12);
    doc.fillColor("#0F172A").fontSize(12).font("Helvetica-Bold").text(receipt.tenant.fullName, 62, y + 26);
    doc.fillColor("#475569").fontSize(9).font("Helvetica").text(
      `Tenant ID: ${receipt.tenant.tenantCode}   |   Room: ${room?.roomNumber ?? "N/A"}   |   Billing Period: ${receipt.bill?.billingPeriod ?? "N/A"}`,
      62,
      y + 45
    );

    // Breakdown table
    y = 295;
    doc.rect(48, y, doc.page.width - 96, 26).fill("#0F172A");
    doc.fillColor("#F8FAFC").fontSize(9).font("Helvetica-Bold");
    doc.text("DESCRIPTION", 62, y + 8);
    doc.text("AMOUNT", 420, y + 8, { width: 110, align: "right" });

    y += 26;
    const rows: Array<[string, string]> = [];
    if (receipt.bill) {
      rows.push(["Fixed Monthly Room Rent", formatMoneyPDF(receipt.bill.fixedRentPaise)]);
      rows.push(["Electricity Charges", formatMoneyPDF(receipt.bill.electricityChargesPaise)]);
      if (receipt.bill.otherChargesPaise > 0) {
        rows.push(["Other Approved Charges", formatMoneyPDF(receipt.bill.otherChargesPaise)]);
      }
      if (receipt.bill.previousOutstandingPaise > 0) {
        rows.push(["Previous Outstanding Balance", formatMoneyPDF(receipt.bill.previousOutstandingPaise)]);
      }
      if (receipt.bill.discountPaise > 0) {
        rows.push(["Authorized Discount", `- ${formatMoneyPDF(receipt.bill.discountPaise)}`]);
      }
      rows.push(["Total Bill Payable", formatMoneyPDF(receipt.bill.totalPayablePaise)]);
    }
    rows.push(["Amount Paid (This Transaction)", formatMoneyPDF(receipt.amountPaise)]);
    if (receipt.bill) {
      rows.push(["Remaining Bill Balance", formatMoneyPDF(receipt.bill.balancePaise)]);
    }

    rows.forEach(([label, val], idx) => {
      const bg = idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
      doc.rect(48, y, doc.page.width - 96, 24).fill(bg);
      doc.fillColor("#0F172A").fontSize(9).font(label.includes("Amount Paid") ? "Helvetica-Bold" : "Helvetica");
      doc.text(label, 62, y + 7);
      doc.text(val, 420, y + 7, { width: 110, align: "right" });
      y += 24;
    });

    if (receipt.bill?.notes) {
      y += 10;
      doc.fillColor("#0369A1").fontSize(8.5).font("Helvetica-Bold").text(
        `Payment Note: ${receipt.bill.notes}`,
        48,
        y,
        { width: doc.page.width - 96 }
      );
      y += 14;
    }

    // QR Code & Verification
    y += 28;
    doc.image(qrBuffer, 48, y, { width: 85 });
    doc.fillColor("#0F172A").fontSize(9).font("Helvetica-Bold").text("Verify Receipt Authenticity", 148, y + 10);
    doc.fillColor("#475569").fontSize(8).font("Helvetica").text(
      `Scan the QR code or visit:\n${verifyUrl}`,
      148,
      y + 26,
      { width: 380 }
    );
    if (receipt.payment.isDemo) {
      doc.fillColor("#D97706").fontSize(9).font("Helvetica-Bold").text(
        "DEMO PAYMENT RECEIPT — Generated in local development simulator.",
        148,
        y + 62
      );
    }

    // Footer (lineBreak: false prevents pdfkit from spilling onto a blank page 2)
    doc.fillColor("#94A3B8").fontSize(8).font("Helvetica").text(
      "This is a computer-generated receipt from Sky Building Management Platform.",
      48,
      doc.page.height - 62,
      { align: "center", width: doc.page.width - 96, lineBreak: false }
    );

    doc.end();
  });

  if (!receipt.pdfStorageKey) {
    const storageKey = `receipts/${receipt.receiptCode}.pdf`;
    // Cache PDF in R2 asynchronously so email/download responds immediately
    void uploadFile({
      key: storageKey,
      body: pdfBuffer,
      contentType: "application/pdf",
    })
      .then(() =>
        prisma.receipt.update({
          where: { id: receipt.id },
          data: {
            pdfStorageKey: storageKey,
            pdfSizeBytes: pdfBuffer.byteLength,
          },
        })
      )
      .catch((err) => {
        console.error("[receipt] Failed to cache PDF in storage:", err);
      });
  }

  return pdfBuffer;
}
