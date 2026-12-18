"use client";

import { useFormStatus } from "react-dom";

/** Primary submit button with a loading state. Use inside a <form>. */
export function SubmitButton({ children, pendingText }: { children: React.ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="min-h-12 w-full rounded-card bg-accent px-4 font-semibold text-accent-ink shadow-sm transition active:scale-[0.99] disabled:opacity-60"
    >
      {pending ? pendingText : children}
    </button>
  );
}
