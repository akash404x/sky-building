import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireRoles } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateCSVString, generateExcelBuffer } from "@/services/export.service";
import { formatDateIST } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    await requireRoles(["SUPER_ADMIN", "ADMIN"]);
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") ?? "bills";
    const format = searchParams.get("format") ?? "xlsx";

    let columns: { header: string; key: string; width?: number }[] = [];
    let rows: Record<string, string | number | null | undefined>[] = [];

    if (type === "expenses") {
      columns = [
        { header: "Expense ID", key: "code", width: 16 },
        { header: "Category", key: "category", width: 20 },
        { header: "Description", key: "description", width: 32 },
        { header: "Vendor", key: "vendor", width: 22 },
        { header: "Amount (INR)", key: "amount", width: 16 },
        { header: "Method", key: "method", width: 16 },
        { header: "Date", key: "date", width: 16 },
      ];
      const expenses = await prisma.expense.findMany({
        where: { isDeleted: false },
        orderBy: { expenseDate: "desc" },
      });
      rows = expenses.map((e) => ({
        code: e.expenseCode,
        category: e.category,
        description: e.description,
        vendor: e.vendor,
        amount: (e.amountPaise / 100).toFixed(2),
        method: e.paymentMethod,
        date: formatDateIST(e.expenseDate),
      }));
    } else if (type === "payments") {
      columns = [
        { header: "Payment ID", key: "code", width: 16 },
        { header: "Tenant", key: "tenant", width: 24 },
        { header: "Amount (INR)", key: "amount", width: 16 },
        { header: "Method", key: "method", width: 16 },
        { header: "Status", key: "status", width: 14 },
        { header: "Date", key: "date", width: 16 },
      ];
      const payments = await prisma.payment.findMany({
        include: { tenant: true },
        orderBy: { paymentDate: "desc" },
      });
      rows = payments.map((p) => ({
        code: p.paymentCode,
        tenant: p.tenant.fullName,
        amount: (p.amountPaise / 100).toFixed(2),
        method: p.method,
        status: p.status,
        date: formatDateIST(p.paymentDate),
      }));
    } else {
      columns = [
        { header: "Bill ID", key: "code", width: 20 },
        { header: "Period", key: "period", width: 12 },
        { header: "Tenant", key: "tenant", width: 24 },
        { header: "Room", key: "room", width: 12 },
        { header: "Rent (INR)", key: "rent", width: 14 },
        { header: "Electricity (INR)", key: "electricity", width: 16 },
        { header: "Total Payable (INR)", key: "total", width: 18 },
        { header: "Paid (INR)", key: "paid", width: 14 },
        { header: "Balance (INR)", key: "balance", width: 14 },
        { header: "Status", key: "status", width: 14 },
      ];
      const bills = await prisma.bill.findMany({
        include: { tenant: true, room: true },
        orderBy: { createdAt: "desc" },
      });
      rows = bills.map((b) => ({
        code: b.billCode,
        period: b.billingPeriod,
        tenant: b.tenant.fullName,
        room: b.room.roomNumber,
        rent: (b.fixedRentPaise / 100).toFixed(2),
        electricity: (b.electricityChargesPaise / 100).toFixed(2),
        total: (b.totalPayablePaise / 100).toFixed(2),
        paid: (b.paidAmountPaise / 100).toFixed(2),
        balance: (b.balancePaise / 100).toFixed(2),
        status: b.status,
      }));
    }

    if (format === "csv") {
      const csv = generateCSVString(columns, rows);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="sky-building-${type}.csv"`,
        },
      });
    }

    const buffer = await generateExcelBuffer(`Sky Building ${type}`, columns, rows);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="sky-building-${type}.xlsx"`,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
