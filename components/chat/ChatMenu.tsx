"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { blockUser, reportUser, type SafetyState } from "@/lib/actions/safety";
import { REPORT_REASONS } from "@/lib/constants";
import { Sheet } from "@/components/ui/Sheet";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

type Member = { id: string; first_name: string | null };

function ReportForm({ member, conversationId, onDone }: { member: Member; conversationId: string; onDone: () => void }) {
  const [state, action] = useActionState(reportUser, {} as SafetyState);
  if (state.done) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-lg">Thank you for telling us.</p>
        <p className="text-muted">We&apos;ll look at it soon. You can also block {member.first_name} so they can&apos;t reach you.</p>
        <button type="button" onClick={onDone} className="min-h-11 w-full rounded-card border border-line font-medium">
          Done
        </button>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="reportedUserId" value={member.id} />
      <input type="hidden" name="conversationId" value={conversationId} />
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm text-muted">What happened with {member.first_name}?</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r.value} className="flex min-h-11 items-center gap-3 rounded-card border border-line px-3">
            <input type="radio" name="reason" value={r.value} required className="size-5 accent-accent" />
            {r.label}
          </label>
        ))}
      </fieldset>
      <div>
        <label htmlFor="report-details" className="text-sm text-muted">
          Anything else? (optional)
        </label>
        <textarea
          id="report-details"
          name="details"
          maxLength={500}
          rows={3}
          className="mt-1 w-full rounded-card border border-line px-3 py-2 text-base outline-none focus:border-accent"
        />
      </div>
      <FormError message={state.error} />
      <SubmitButton pendingText="Sending…">Send report</SubmitButton>
    </form>
  );
}

type View = { kind: "menu" } | { kind: "report"; member: Member } | { kind: "block"; member: Member };

/** Three-dots menu: View profile, Report, Block, for each other person in the chat. */
export function ChatMenu({ members, conversationId }: { members: Member[]; conversationId: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ kind: "menu" });
  const close = () => {
    setOpen(false);
    setView({ kind: "menu" });
  };
  const row = "flex min-h-12 w-full items-center rounded-card px-3 text-left hover:bg-bg";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Chat options"
        className="-mr-2 flex size-11 items-center justify-center rounded-full text-xl"
      >
        ⋯
      </button>
      <Sheet
        open={open}
        onClose={close}
        title={view.kind === "report" ? "Report" : view.kind === "block" ? `Block ${view.member.first_name}?` : "Chat options"}
      >
        {view.kind === "menu" && (
          <div className="space-y-4">
            {members.map((m) => (
              <div key={m.id} className="space-y-1">
                {members.length > 1 && <p className="px-3 text-sm font-medium text-muted">{m.first_name}</p>}
                <Link href={`/u/${m.id}`} className={row}>
                  View {m.first_name}&apos;s profile
                </Link>
                <button type="button" onClick={() => setView({ kind: "report", member: m })} className={row}>
                  Report {m.first_name}
                </button>
                <button type="button" onClick={() => setView({ kind: "block", member: m })} className={`${row} text-red-700`}>
                  Block {m.first_name}
                </button>
              </div>
            ))}
          </div>
        )}
        {view.kind === "report" && <ReportForm member={view.member} conversationId={conversationId} onDone={close} />}
        {view.kind === "block" && (
          <form action={blockUser} className="space-y-4">
            <input type="hidden" name="userId" value={view.member.id} />
            <p className="text-muted">
              You won&apos;t see each other&apos;s plans, profiles or messages, and this chat closes. They aren&apos;t told. You can
              unblock later from your profile.
            </p>
            <button type="submit" className="min-h-12 w-full rounded-card bg-red-700 font-semibold text-white">
              Block {view.member.first_name}
            </button>
            <button type="button" onClick={() => setView({ kind: "menu" })} className="min-h-11 w-full rounded-card border border-line">
              Cancel
            </button>
          </form>
        )}
      </Sheet>
    </>
  );
}
