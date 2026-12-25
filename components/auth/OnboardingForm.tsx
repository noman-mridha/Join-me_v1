"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { completeOnboarding, type FormState } from "@/lib/actions/profile";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { LIMITS, LOOKING_FOR, PROFILE_PROMPTS, PROMPT_ANSWER_MAX } from "@/lib/constants";

type Props = {
  categories: { id: number; name: string; emoji: string | null }[];
};

const field = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

export function OnboardingForm({ categories }: Props) {
  const [state, action] = useActionState(completeOnboarding, {} as FormState);
  const tzInput = useRef<HTMLInputElement>(null);
  const nextInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (tzInput.current) tzInput.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    // Where to go after this, e.g. back to the plan they tapped Join on.
    if (nextInput.current) nextInput.current.value = new URLSearchParams(window.location.search).get("next") ?? "/";
  }, []);

  return (
    <form action={action} className="mt-6 space-y-6">
      {/* So times show in your own time zone. You can change it later on your profile. */}
      <input ref={tzInput} type="hidden" name="timeZone" defaultValue="" />
      <input ref={nextInput} type="hidden" name="next" defaultValue="/" />
      <div className="space-y-2">
        <label htmlFor="firstName" className="block text-sm font-medium">
          First name
        </label>
        <input
          id="firstName"
          name="firstName"
          autoComplete="given-name"
          maxLength={LIMITS.firstName}
          required
          className={field}
        />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">What do you enjoy?</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input type="checkbox" name="interests" value={c.id} className="peer sr-only" />
              <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span aria-hidden>{c.emoji}</span>
                {c.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">What are you here to find? (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {LOOKING_FOR.map((l) => (
            <label key={l.value} className="cursor-pointer">
              <input type="checkbox" name="lookingFor" value={l.value} className="peer sr-only" />
              <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span aria-hidden>{l.emoji}</span>
                {l.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <p className="text-sm font-medium" id="first-answer">
          Tell people one thing about you (optional)
        </p>
        <p className="text-sm text-muted">Hosts can read this before they say yes. You can add more answers later.</p>
        <label htmlFor="promptQ0" className="sr-only">Question</label>
        <select id="promptQ0" name="promptQ0" defaultValue="when_we_meet" aria-describedby="first-answer" className={field}>
          {PROFILE_PROMPTS.map((p) => (
            <option key={p.key} value={p.key}>{p.label}</option>
          ))}
        </select>
        <label htmlFor="promptA0" className="sr-only">Your answer</label>
        <textarea
          id="promptA0"
          name="promptA0"
          maxLength={PROMPT_ANSWER_MAX}
          rows={2}
          placeholder="Your answer"
          className={`${field} py-3`}
        />
      </div>

      <div className="space-y-3 rounded-card border border-line bg-surface p-4">
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" name="adult" required className="mt-1 size-5 accent-accent" />
          <span>I am 18 or older.</span>
        </label>
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" name="agree" required className="mt-1 size-5 accent-accent" />
          <span>
            I agree to the{" "}
            <Link href="/terms" target="_blank" className="text-accent underline">
              Terms
            </Link>
            ,{" "}
            <Link href="/privacy" target="_blank" className="text-accent underline">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link href="/rules" target="_blank" className="text-accent underline">
              Community rules
            </Link>
            . I&apos;ll meet in public places and treat people kindly.
          </span>
        </label>
      </div>

      <FormError message={state.error} />
      <SubmitButton pendingText="Saving…">Let&apos;s go</SubmitButton>
      <p className="text-center text-sm text-muted">You can add a photo and more about you later.</p>
    </form>
  );
}
