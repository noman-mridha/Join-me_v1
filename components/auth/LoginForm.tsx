"use client";

import { useActionState, useEffect, useState } from "react";
import { sendCode, verifyCode, type LoginMethod, type LoginState } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

const input =
  "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

type Props = { next?: string; phoneEnabled: boolean; onDone?: (next: string) => void };

/** Phone (or email) -> 6-digit code -> signed in. */
export function LoginForm({ next = "/", phoneEnabled, onDone }: Props) {
  const [method, setMethod] = useState<LoginMethod>(phoneEnabled ? "phone" : "email");
  const initial: LoginState = { step: "start", method, target: "" };
  const [sent, sendAction] = useActionState(sendCode, initial);
  const [checked, verifyAction] = useActionState(verifyCode, { ...initial, step: "code" } as LoginState);
  const codeStep = sent.step === "code" && sent.method === method;

  useEffect(() => {
    if (checked.step === "done" && checked.next) onDone?.(checked.next);
  }, [checked, onDone]);

  if (!codeStep) {
    return (
      <div className="mt-6 space-y-4">
        {phoneEnabled && (
          <div role="tablist" aria-label="Sign in with" className="grid grid-cols-2 gap-1 rounded-card bg-accent-soft p-1">
            {(["phone", "email"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={method === m}
                onClick={() => setMethod(m)}
                className={`min-h-11 rounded-xl font-medium ${method === m ? "bg-surface shadow-sm" : "text-muted"}`}
              >
                {m === "phone" ? "Phone number" : "Email"}
              </button>
            ))}
          </div>
        )}
        <form action={sendAction} className="space-y-3">
          <input type="hidden" name="method" value={method} />
          {method === "phone" ? (
            <>
              <label className="block text-sm font-medium" htmlFor="phone">
                Your mobile number
              </label>
              <div className="flex gap-2">
                <span className="flex min-h-12 items-center rounded-card border border-line bg-surface px-3 text-muted">+880</span>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  required
                  placeholder="1712 345678"
                  className={input}
                />
              </div>
            </>
          ) : (
            <>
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
                placeholder="you@example.com"
                className={input}
              />
            </>
          )}
          <FormError message={sent.method === method ? sent.error : undefined} />
          <SubmitButton pendingText="Sending…">Send code</SubmitButton>
          <p className="text-center text-xs text-muted">
            {method === "phone" ? "We'll text you a 6-digit code." : "We'll email you a 6-digit code."} Others only see
            your first name and what you add to your profile.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      <form action={verifyAction} className="space-y-3">
        <label className="block text-sm font-medium" htmlFor="code">
          Enter the code we sent to {sent.target}
        </label>
        <input type="hidden" name="method" value={method} />
        <input type="hidden" name="target" value={sent.target} />
        <input type="hidden" name="next" value={next} />
        {onDone && <input type="hidden" name="inline" value="1" />}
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
        <FormError message={checked.error} />
        <SubmitButton pendingText="Checking…">Sign in</SubmitButton>
      </form>
      <form action={sendAction}>
        <input type="hidden" name="method" value={method} />
        <input type="hidden" name={method} value={sent.target} />
        <button type="submit" className="min-h-11 w-full text-sm text-muted underline">
          Send a new code
        </button>
      </form>
    </div>
  );
}
