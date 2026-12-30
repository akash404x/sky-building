import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { formatDateTimeIST } from "@/lib/utils";
import { sendTenantMessageAction } from "@/app/tenant/actions";
import { SubmitButton } from "@/components/ui/SubmitButton";

export const dynamic = "force-dynamic";

export default async function TenantMessagesPage() {
  const user = await getSessionUser();
  if (!user || !user.tenantId) redirect("/login");

  const conversations = await prisma.conversation.findMany({
    where: { tenantId: user.tenantId },
    include: {
      messages: { include: { sender: true }, orderBy: { createdAt: "asc" } },
    },
  });

  const messages = conversations.flatMap((c) => c.messages);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Messages with Owner
        </h1>
        <p className="text-sm text-slate-500">Private direct communication channel.</p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#0B1736] p-5 space-y-4">
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-500">No messages yet. Start a conversation below.</p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] p-3 text-xs"
              >
                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {m.sender.fullName}
                  </span>
                  <span>{formatDateTimeIST(m.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{m.body}</p>
              </div>
            ))
          )}
        </div>

        <form action={sendTenantMessageAction} className="flex gap-2 pt-2 border-t border-slate-200 dark:border-[#1E3355]">
          <input
            name="body"
            required
            placeholder="Type your message to the building owner..."
            className="flex-1 rounded-lg border border-slate-200 dark:border-[#1E3355] bg-slate-50 dark:bg-[#06122D] px-3 py-2 text-sm"
          />
          <SubmitButton
            pendingText="Sending..."
            className="rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-4 py-2 text-sm font-semibold text-white dark:text-slate-950"
          >
            Send
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
