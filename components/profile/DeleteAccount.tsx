"use client";

import { useActionState, useState } from "react";
import { deleteAccount, type FormState } from "@/lib/actions/profile";
import { FormError } from "@/components/ui/FormError";
import { useFormStatus } from "react-dom";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="min-h-12 w-full rounded-card bg-red-700 font-semibold text-white disabled:opacity-60">
      {pending ? "Deleting…" : "Yes, delete everything"}
    </button>
  );
}

export function DeleteAccount() {
  const [asking, setAsking] = useState(false);
  const [state, action] = useActionState(deleteAccount, {} as FormState);
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="min-h-11 w-full rounded-card text-red-700 dark:text-red-300 underline">
        Delete my account
      </button>
    );
  }
  return (
    <form action={action} className="space-y-3 rounded-card border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-4">
      <p className="font-medium">Delete your account?</p>
      <p className="text-sm">
        This removes your profile, photo, plans, chats and free statuses for good. It can&apos;t be undone.
      </p>
      <FormError message={state.error} />
      <ConfirmButton />
      <button type="button" onClick={() => setAsking(false)} className="min-h-11 w-full rounded-card border border-line bg-surface">
        Keep my account
      </button>
    </form>
  );
}
