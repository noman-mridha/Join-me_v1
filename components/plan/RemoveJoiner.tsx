"use client";

import { useState } from "react";
import { removeJoiner } from "@/lib/actions/posts";
import { SubmitButton } from "@/components/ui/Button";

/** Asks once before the host removes someone. */
export function RemoveJoiner({ postId, userId, name }: { postId: string; userId: string; name: string | null }) {
  const [asking, setAsking] = useState(false);
  const who = name ?? "this person";
  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="min-h-11 px-2 text-sm text-muted underline underline-offset-2"
        aria-label={`Remove ${who}`}
      >
        Remove
      </button>
    );
  }
  return (
    <form action={removeJoiner} className="w-full space-y-2 rounded-xl bg-bg p-3">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="userId" value={userId} />
      <p className="text-sm">
        Remove {who} from this plan? They&apos;ll get a notice, can&apos;t message in this chat and can&apos;t join again.
      </p>
      <div className="flex gap-2">
        <SubmitButton pendingText="Removing…">Yes, remove</SubmitButton>
        <button type="button" onClick={() => setAsking(false)} className="min-h-11 flex-1 rounded-card border border-line text-sm font-medium">
          Keep
        </button>
      </div>
    </form>
  );
}
