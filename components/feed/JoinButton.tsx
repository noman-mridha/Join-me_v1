"use client";

import { useActionState } from "react";
import { joinPost, type JoinState } from "@/lib/actions/posts";
import { SubmitButton } from "@/components/ui/Button";

export function JoinButton({ postId }: { postId: string }) {
  const [state, action] = useActionState(joinPost, {} as JoinState);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="postId" value={postId} />
      <SubmitButton pendingText="Joining…">Join</SubmitButton>
      {state.error && <p className="text-center text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
