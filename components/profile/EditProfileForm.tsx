"use client";

import { useActionState } from "react";
import { updateProfile, type FormState } from "@/lib/actions/profile";
import { LIMITS, LOOKING_FOR, MAX_PROMPTS, PROFILE_LANGUAGES, PROFILE_PROMPTS, PROMPT_ANSWER_MAX, WORK_MAX } from "@/lib/constants";
import { readPrompts } from "@/lib/profile";
import type { Json } from "@/types/database";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

type Props = {
  profile: {
    first_name: string | null;
    area_id: number | null;
    bio: string | null;
    hobbies: string[];
    time_zone: string | null;
    prompts: Json;
    languages: string[];
    work: string | null;
    looking_for: string[];
  };
  /** Every time zone name, for the picker. */
  timeZones: string[];
  interests: number[];
  areas: { id: number; name: string }[];
  categories: { id: number; name: string; emoji: string | null }[];
};

const field = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

export function EditProfileForm({ profile, interests, areas, categories, timeZones }: Props) {
  const [state, action] = useActionState(updateProfile, {} as FormState & { saved?: boolean });
  const answers = readPrompts(profile.prompts);
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="firstName" className="text-sm font-medium">First name</label>
        <input id="firstName" name="firstName" defaultValue={profile.first_name ?? ""} maxLength={LIMITS.firstName} required className={field} />
      </div>
      <div className="space-y-1">
        <label htmlFor="areaId" className="text-sm font-medium">Area in Dhaka (optional)</label>
        <select id="areaId" name="areaId" defaultValue={profile.area_id ?? ""} className={field}>
          <option value="">No area</option>
          {areas.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="timeZone" className="text-sm font-medium">Time zone</label>
        <select id="timeZone" name="timeZone" defaultValue={profile.time_zone ?? ""} className={field}>
          <option value="">Automatic (from your phone)</option>
          {timeZones.map((tz) => (
            <option key={tz} value={tz}>{tz.replaceAll("_", " ")}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <label htmlFor="bio" className="text-sm font-medium">Bio (optional)</label>
        <textarea id="bio" name="bio" defaultValue={profile.bio ?? ""} maxLength={LIMITS.bio} rows={3} className={`${field} py-3`} />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Interests</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input type="checkbox" name="interests" value={c.id} defaultChecked={interests.includes(c.id)} className="peer sr-only" />
              <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span aria-hidden>{c.emoji}</span>
                {c.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1">
        <label htmlFor="hobbies" className="text-sm font-medium">Hobbies (optional, put a comma between each)</label>
        <input id="hobbies" name="hobbies" defaultValue={profile.hobbies.join(", ")} placeholder="photography, football, cooking" className={field} />
      </div>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">About you (optional)</legend>
        <p className="text-sm text-muted">
          Answer up to {MAX_PROMPTS} questions. A few honest lines help people feel they know you before you meet.
        </p>
        {Array.from({ length: MAX_PROMPTS }, (_, i) => (
          <div key={i} className="space-y-2 rounded-card border border-line bg-surface p-3">
            <label htmlFor={`promptQ${i}`} className="sr-only">Question {i + 1}</label>
            <select id={`promptQ${i}`} name={`promptQ${i}`} defaultValue={answers[i]?.q ?? ""} className={field}>
              <option value="">Pick a question</option>
              {PROFILE_PROMPTS.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
            <label htmlFor={`promptA${i}`} className="sr-only">Your answer to question {i + 1}</label>
            <textarea
              id={`promptA${i}`}
              name={`promptA${i}`}
              defaultValue={answers[i]?.a ?? ""}
              maxLength={PROMPT_ANSWER_MAX}
              rows={2}
              placeholder="Your answer"
              className={`${field} py-3`}
            />
          </div>
        ))}
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Here to find (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {LOOKING_FOR.map((l) => (
            <label key={l.value} className="cursor-pointer">
              <input type="checkbox" name="lookingFor" value={l.value} defaultChecked={profile.looking_for.includes(l.value)} className="peer sr-only" />
              <span className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span aria-hidden>{l.emoji}</span>
                {l.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Languages you speak (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {PROFILE_LANGUAGES.map((l) => (
            <label key={l} className="cursor-pointer">
              <input type="checkbox" name="languages" value={l} defaultChecked={profile.languages.includes(l)} className="peer sr-only" />
              <span className="flex min-h-11 items-center rounded-full border border-line bg-surface px-4 peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                {l}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1">
        <label htmlFor="work" className="text-sm font-medium">Work or study (optional)</label>
        <input id="work" name="work" defaultValue={profile.work ?? ""} maxLength={WORK_MAX} placeholder="Student, or Works in sales" aria-describedby="work-hint" className={field} />
        <p id="work-hint" className="text-xs text-muted">No need to name your company or school.</p>
      </div>
      <FormError message={state.error} />
      {state.saved && <p role="status" className="text-sm text-green-700 dark:text-green-400">Saved.</p>}
      <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
    </form>
  );
}
