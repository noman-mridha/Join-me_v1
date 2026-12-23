"use client";

import { useActionState } from "react";
import { joinWaitlist, type WaitlistState } from "@/lib/actions/posts";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

export function WaitlistButton({ postId }: { postId: string }) {
  const [state, action] = useActionState(joinWaitlist, {} as WaitlistState);
  return (
    <form action={action} className="space-y-2 rounded-card bg-bg p-4 text-center">
      <input type="hidden" name="postId" value={postId} />
      <p className="font-medium">This plan is full.</p>
      <p className="text-sm text-muted">Join the waiting list. If someone leaves, the first person waiting gets the spot and a notice.</p>
      <SubmitButton pendingText="Adding you…">Join the waiting list</SubmitButton>
      <FormError message={state.error} />
    </form>
  );
}
