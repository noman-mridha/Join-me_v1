"use client";

import { useActionState } from "react";
import { reportUser, type SafetyState } from "@/lib/actions/safety";
import { REPORT_REASONS } from "@/lib/constants";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

export type Member = { id: string; first_name: string | null };

/** Pick a reason, add a note, send. Shared by the chat menu, plan cards and profiles. */
export function ReportForm({
  member,
  conversationId,
  postId,
  message,
  onDone,
}: {
  member: Member;
  conversationId?: string;
  postId?: string;
  /** A single chat message being reported. */
  message?: { id: number; body: string };
  onDone: () => void;
}) {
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
      {conversationId && <input type="hidden" name="conversationId" value={conversationId} />}
      {postId && <input type="hidden" name="postId" value={postId} />}
      {message && (
        <>
          <input type="hidden" name="messageId" value={message.id} />
          <blockquote className="rounded-xl bg-bg p-3 text-sm">
            <span className="block text-xs text-muted">The message</span>
            <span className="line-clamp-4 whitespace-pre-wrap break-words">{message.body}</span>
          </blockquote>
        </>
      )}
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
