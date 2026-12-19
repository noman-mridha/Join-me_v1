"use client";

import { useActionState } from "react";
import { sendFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

export function FeedbackForm() {
  const [state, action] = useActionState(sendFeedback, {} as FeedbackState);

  if (state.sent) {
    return <p className="rounded-card bg-accent-soft p-4 text-sm">Thank you! We read every message.</p>;
  }

  return (
    <form action={action} className="space-y-2 rounded-card border border-line bg-surface p-4">
      <label htmlFor="feedback-body" className="block text-sm text-muted">
        Something confusing, broken or missing? Only the Join Me team reads this. To report a person, use the ⋯ button on
        their profile or chat instead.
      </label>
      <textarea
        id="feedback-body"
        name="body"
        required
        minLength={3}
        maxLength={1000}
        rows={3}
        placeholder="I wish I could…"
        className="w-full rounded-card border border-line bg-surface px-3 py-2 text-base outline-none focus:border-accent"
      />
      <FormError message={state.error} />
      <SubmitButton pendingText="Sending…">Send</SubmitButton>
    </form>
  );
}
