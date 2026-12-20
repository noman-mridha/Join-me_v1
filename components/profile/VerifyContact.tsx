"use client";

import { useActionState, useState } from "react";
import { confirmVerify, startVerify, type VerifyKind, type VerifyState } from "@/lib/actions/account";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

const input = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

/** Optional: add and verify an email (or phone) with a 6-digit code. The address itself is never shown to others. */
export function VerifyContact({ kind }: { kind: VerifyKind }) {
  const [open, setOpen] = useState(false);
  const [sent, send] = useActionState(startVerify.bind(null, kind), { step: "start", target: "" } as VerifyState);
  const [checked, confirm] = useActionState(confirmVerify.bind(null, kind), { step: "code", target: "" } as VerifyState);
  const label = kind === "email" ? "email" : "phone number";

  if (checked.step === "done") return <p className="text-sm text-green-700 dark:text-green-400">Your {label} is verified ✓</p>;
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-11 text-sm font-medium text-accent underline">
        Verify your {label} (optional)
      </button>
    );
  }
  if (sent.step !== "code") {
    return (
      <form action={send} className="space-y-2">
        <label htmlFor={`verify-${kind}`} className="text-sm">
          {kind === "email" ? "Your email" : "Your Bangladesh mobile number"}
        </label>
        <input
          id={`verify-${kind}`}
          name="value"
          type={kind === "email" ? "email" : "tel"}
          inputMode={kind === "email" ? "email" : "tel"}
          autoComplete={kind === "email" ? "email" : "tel"}
          required
          className={input}
        />
        <FormError message={sent.error} />
        <SubmitButton pendingText="Sending…">Send code</SubmitButton>
      </form>
    );
  }
  return (
    <form action={confirm} className="space-y-2">
      <input type="hidden" name="target" value={sent.target} />
      <label htmlFor={`code-${kind}`} className="text-sm">
        Enter the code we sent to {sent.target}
      </label>
      <input
        id={`code-${kind}`}
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={8}
        required
        className={`${input} text-center text-xl tracking-[0.3em]`}
      />
      <FormError message={checked.error} />
      <SubmitButton pendingText="Checking…">Verify</SubmitButton>
    </form>
  );
}
