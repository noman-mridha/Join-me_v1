"use client";

import { useActionState } from "react";
import { sendCode, verifyCode, type LoginState } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

const input =
  "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

export function LoginForm() {
  const [emailState, emailAction] = useActionState(sendCode, { step: "email", email: "" } as LoginState);
  const [codeState, codeAction] = useActionState(verifyCode, { step: "code", email: "" } as LoginState);
  const email = emailState.email;

  if (emailState.step === "email") {
    return (
      <form action={emailAction} className="mt-8 space-y-3">
        <label className="block text-sm font-medium" htmlFor="email">
          Your email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          defaultValue={email}
          placeholder="you@example.com"
          className={input}
        />
        <FormError message={emailState.error} />
        <SubmitButton pendingText="Sending…">Send code</SubmitButton>
      </form>
    );
  }

  return (
    <div className="mt-8 space-y-3">
      <form action={codeAction} className="space-y-3">
        <label className="block text-sm font-medium" htmlFor="code">
          Enter the code we sent to {email}
        </label>
        <input type="hidden" name="email" value={email} />
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={8}
          required
          autoFocus
          placeholder="123456"
          className={`${input} text-center text-2xl tracking-[0.4em]`}
        />
        <FormError message={codeState.error} />
        <SubmitButton pendingText="Checking…">Sign in</SubmitButton>
      </form>
      <form action={emailAction}>
        <input type="hidden" name="email" value={email} />
        <button type="submit" className="min-h-11 w-full text-sm text-muted underline">
          Send a new code
        </button>
      </form>
    </div>
  );
}
