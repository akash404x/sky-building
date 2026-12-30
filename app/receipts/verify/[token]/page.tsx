import { CheckCircle2, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/utils";
import { Logo } from "@/components/brand/Logo";

export const dynamic = "force-dynamic";

export default async function VerifyReceiptPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const receipt = await prisma.receipt.findUnique({
    where: { verificationToken: token },
    include: {
      payment: true,
      bill: { include: { room: true } },
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#020617]">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-8 text-center">
        <div className="flex justify-center mb-6">
          <Logo href="/" />
        </div>
        {receipt && !receipt.isCancelled ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
              Verified Receipt
            </h1>
            <p className="mt-1 text-sm font-mono text-sky-600 dark:text-[#00BFFF]">
              {receipt.receiptCode}
            </p>
            <dl className="mt-6 space-y-2 text-sm text-left border-t border-slate-200 dark:border-[#1E3355] pt-4">
              <div className="flex justify-between">
                <dt className="text-slate-500">Amount Paid</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-50">
                  {formatINR(receipt.amountPaise)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Method</dt>
                <dd className="text-slate-800 dark:text-slate-200">{receipt.payment.method}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Issued Date</dt>
                <dd className="text-slate-800 dark:text-slate-200">{formatDateIST(receipt.issuedAt)}</dd>
              </div>
              {receipt.bill?.room && (
                <div className="flex justify-between">
                  <dt className="text-slate-500">Room</dt>
                  <dd className="text-slate-800 dark:text-slate-200">
                    {receipt.bill.room.roomNumber}
                  </dd>
                </div>
              )}
            </dl>
          </>
        ) : (
          <>
            <XCircle className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-50">
              Invalid or Cancelled Receipt
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              This receipt verification token could not be confirmed.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
