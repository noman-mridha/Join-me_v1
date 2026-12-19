"use client";

import Link from "next/link";
import { useActionState } from "react";
import { completeOnboarding, type FormState } from "@/lib/actions/profile";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { LIMITS } from "@/lib/constants";

type Props = {
  areas: { id: number; name: string }[];
  categories: { id: number; name: string; emoji: string | null }[];
};

const field = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

export function OnboardingForm({ areas, categories }: Props) {
  const [state, action] = useActionState(completeOnboarding, {} as FormState);

  return (
    <form action={action} className="mt-6 space-y-6">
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

      <div className="space-y-2">
        <label htmlFor="areaId" className="block text-sm font-medium">
          Your area
        </label>
        <select id="areaId" name="areaId" required defaultValue="" className={field}>
          <option value="" disabled>
            Pick your area
          </option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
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
      <p className="text-center text-sm text-muted">You can add a photo and bio later.</p>
    </form>
  );
}
