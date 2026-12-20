"use client";

import { useActionState, useState } from "react";
import { cancelPost } from "@/lib/actions/posts";
import type { FormState } from "@/lib/actions/profile";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

/** Host only. Asks once, with an optional note for the people who joined. */
export function CancelPlan({ postId, joined }: { postId: string; joined: number }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(cancelPost, {} as FormState);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 w-full rounded-card px-4 text-sm font-medium text-red-700 dark:text-red-300 underline-offset-2 hover:underline"
      >
        Cancel plan
      </button>
    );
  }

  return (
    <form action={action} className="space-y-3 rounded-card border border-line bg-surface p-4">
      <input type="hidden" name="postId" value={postId} />
      <p className="font-semibold">Cancel this plan?</p>
      <p className="text-sm text-muted">
        {joined > 0
          ? `The ${joined === 1 ? "person" : `${joined} people`} who joined will be told. This can't be undone.`
          : "Nobody has joined yet. This can't be undone."}
      </p>
      {joined > 0 && (
        <div className="space-y-1">
          <label htmlFor="cancel-note" className="block text-sm font-medium">
            Message to them <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="cancel-note"
            name="note"
            maxLength={200}
            rows={2}
            placeholder="Sorry, something came up."
            className="w-full rounded-card border border-line bg-surface px-3 py-2 text-base outline-none focus:border-accent"
          />
        </div>
      )}
      <FormError message={state.error} />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-12 flex-1 rounded-card border border-line font-medium"
        >
          Keep plan
        </button>
        <div className="flex-1">
          <SubmitButton pendingText="Cancelling…">Yes, cancel it</SubmitButton>
        </div>
      </div>
    </form>
  );
}
