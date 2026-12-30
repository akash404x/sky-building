import Link from "next/link";
import { Check, MessageCircle, Phone, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateIST, formatDateTimeIST } from "@/lib/utils";
import {
  approveEnquiryAction,
  rejectEnquiryAction,
  sendAdminMessageAction,
} from "@/app/admin/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";
import {
  BulkDeleteSection,
  BulkItemCheckbox,
} from "@/components/admin/BulkDeleteSection";

export const dynamic = "force-dynamic";

function formatWhatsAppNumber(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export default async function AdminMessagesPage() {
  const [conversations, enquiries] = await Promise.all([
    prisma.conversation.findMany({
      include: {
        tenant: true,
        messages: { include: { sender: true }, orderBy: { createdAt: "asc" } },
      },
      orderBy: { lastMessageAt: "desc" },
    }),
    prisma.enquiry.findMany({
      include: { room: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Messages & Enquiries
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Direct resident conversations and public room enquiries with Call, WhatsApp, Approve, Reject, and password-protected bulk delete.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-sm font-semibold">Resident Conversations</h2>
          <BulkDeleteSection
            entityType="conversations"
            allIds={conversations.map((c) => c.id)}
            label="conversations"
          >
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-500">No resident conversations yet.</p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1E3355] pb-2">
                    <div className="flex items-center gap-2.5">
                      <BulkItemCheckbox id={c.id} />
                      <span className="font-semibold text-sm">{c.tenant.fullName}</span>
                    </div>
                    <span className="text-xs text-slate-500">{c.subject}</span>
                  </div>
                  <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                    {c.messages.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg bg-slate-50 dark:bg-[#06122D] p-2.5"
                      >
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {m.sender.fullName}
                          </span>
                          <span>{formatDateTimeIST(m.createdAt)}</span>
                        </div>
                        <p>{m.body}</p>
                      </div>
                    ))}
                  </div>
                  <form action={sendAdminMessageAction} className="flex gap-2">
                    <input type="hidden" name="conversationId" value={c.id} />
                    <input
                      name="body"
                      required
                      placeholder="Write a reply..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-1.5 text-xs"
                    />
                    <SubmitButton
                      pendingText="Sending..."
                      className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                    >
                      Send
                    </SubmitButton>
                  </form>
                </div>
              ))
            )}
          </BulkDeleteSection>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold">Public Room Enquiries</h2>
          <BulkDeleteSection
            entityType="enquiries"
            allIds={enquiries.map((e) => e.id)}
            label="enquiries"
          >
            {enquiries.length === 0 ? (
              <p className="text-xs text-slate-500">No enquiries submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {enquiries.map((eq) => {
                  const waNum = formatWhatsAppNumber(eq.mobile);
                  const waMsg = encodeURIComponent(
                    `Hello ${eq.name}, regarding your room enquiry at Sky Building${
                      eq.room ? ` for Room ${eq.room.roomNumber}` : ""
                    }.`
                  );
                  const isApproved = eq.status === "SCHEDULED" || eq.status === "CONVERTED";
                  const isRejected = eq.status === "CLOSED";

                  return (
                    <div
                      key={eq.id}
                      className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-4 text-xs space-y-2.5"
                    >
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2.5">
                          <BulkItemCheckbox id={eq.id} />
                          <span className="font-semibold text-sm">{eq.name}</span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            isApproved
                              ? "bg-emerald-500/15 text-emerald-500"
                              : isRejected
                              ? "bg-red-500/15 text-red-500"
                              : "bg-sky-500/10 text-sky-500"
                          }`}
                        >
                          {isApproved ? "APPROVED (PENDING)" : isRejected ? "REJECTED" : eq.status}
                        </span>
                      </div>

                      <div className="space-y-1 text-slate-500 dark:text-slate-400">
                        <p>
                          Mobile: <span className="font-medium text-slate-800 dark:text-slate-200">{eq.mobile}</span>
                          {eq.email ? ` • ${eq.email}` : ""}
                        </p>
                        <p>
                          People staying: <span className="font-semibold text-slate-800 dark:text-slate-200">{eq.occupantCount}</span>
                          {eq.expectedMoveIn ? ` • Move-in: ${formatDateIST(eq.expectedMoveIn)}` : ""}
                        </p>
                        {eq.room && (
                          <p className="text-sky-600 dark:text-[#00BFFF] font-medium">
                            Room: {eq.room.roomNumber} (Current status: {eq.room.status})
                          </p>
                        )}
                        {eq.message && (
                          <p className="pt-1 text-slate-700 dark:text-slate-300">{eq.message}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-[#1E3355]">
                        <a
                          href={`tel:${eq.mobile}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 dark:text-[#00BFFF] hover:bg-sky-500/20"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          Call
                        </a>

                        <a
                          href={`https://wa.me/${waNum}?text=${waMsg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>

                        {!isApproved && (
                          <form action={approveEnquiryAction.bind(null, eq.id)}>
                            <SubmitButton
                              pendingText="Approving..."
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:opacity-90"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve (Move to Pending)
                            </SubmitButton>
                          </form>
                        )}

                        {!isRejected && (
                          <form action={rejectEnquiryAction.bind(null, eq.id)}>
                            <SubmitButton
                              pendingText="Rejecting..."
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-500/10"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </SubmitButton>
                          </form>
                        )}

                        {isApproved && eq.room?.status === "RESERVED" && (
                          <Link
                            href="/admin/tenants/new"
                            className="ml-auto text-xs font-semibold text-sky-600 dark:text-[#00BFFF] hover:underline"
                          >
                            Create Tenant →
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </BulkDeleteSection>
        </div>
      </div>
    </div>
  );
}
