"use client";

import { useActionState } from "react";
import { updateProfile, type FormState } from "@/lib/actions/profile";
import { LIMITS } from "@/lib/constants";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";

type Props = {
  profile: { first_name: string | null; area_id: number | null; bio: string | null; hobbies: string[]; time_zone: string | null };
  /** Every time zone name, for the picker. */
  timeZones: string[];
  interests: number[];
  areas: { id: number; name: string }[];
  categories: { id: number; name: string; emoji: string | null }[];
};

const field = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";

export function EditProfileForm({ profile, interests, areas, categories, timeZones }: Props) {
  const [state, action] = useActionState(updateProfile, {} as FormState & { saved?: boolean });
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
      <FormError message={state.error} />
      {state.saved && <p role="status" className="text-sm text-green-700 dark:text-green-400">Saved.</p>}
      <SubmitButton pendingText="Saving…">Save profile</SubmitButton>
    </form>
  );
}
