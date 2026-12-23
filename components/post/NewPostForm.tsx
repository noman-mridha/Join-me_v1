"use client";

import { useActionState, useState } from "react";
import { createPost } from "@/lib/actions/posts";
import type { FormState } from "@/lib/actions/profile";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { LIMITS, LISTENER_NOTE, LISTENER_SLUG, ONLINE_GAMES_SLUG, TITLE_PLACEHOLDERS } from "@/lib/constants";

type Category = {
  id: number;
  slug: string;
  name: string;
  emoji: string | null;
  supports_online: boolean;
  supports_offline: boolean;
};

type Props = {
  categories: Category[];
  areas: { id: number; name: string }[];
  myArea: number | null;
  minLocal: string;
  /** Readable name of the poster's time zone, e.g. "Dhaka". */
  zone: string;
  initialCategoryId?: number | null;
};

const field = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";
const pill = "flex min-h-11 items-center justify-center rounded-full border border-line bg-surface px-4 text-sm peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-accent";

export function NewPostForm({ categories, areas, myArea, minLocal, zone, initialCategoryId = null }: Props) {
  const [state, action] = useActionState(createPost, {} as FormState);
  const [catId, setCatId] = useState<number | null>(initialCategoryId);
  const [mode, setMode] = useState<"online" | "offline">("offline");
  const [when, setWhen] = useState<"now" | "custom" | "flexible">("now");

  const cat = categories.find((c) => c.id === catId);
  const both = !cat || (cat.supports_online && cat.supports_offline);
  const effectiveMode = cat && !both ? (cat.supports_offline ? "offline" : "online") : mode;

  const times = [
    ["now", "Now"],
    ["custom", "Pick a day and time"],
    ["flexible", "Decide in chat"],
  ] as const;
  const whenHelp = {
    now: "Starts now and lasts 2 hours.",
    custom: `Lasts 2 hours from the time you pick (${zone} time). Others see it in their own time.`,
    flexible: "Agree on a time with the people who join. The plan stays open for 7 days.",
  }[when];

  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">What are you up for?</legend>
        <div className="grid grid-cols-4 gap-2">
          {categories.map((c) => (
            <label key={c.id} className="cursor-pointer">
              <input
                type="radio"
                name="categoryId"
                value={c.id}
                required
                defaultChecked={c.id === initialCategoryId}
                className="peer sr-only"
                onChange={() => setCatId(c.id)}
              />
              <span className="flex aspect-square flex-col items-center justify-center gap-1 rounded-card border border-line bg-surface p-1 text-center text-xs peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                <span aria-hidden className="text-2xl">
                  {c.emoji}
                </span>
                {c.name}
              </span>
            </label>
          ))}
        </div>
        {cat?.slug === LISTENER_SLUG && (
          <p role="note" className="mt-3 rounded-card bg-accent-soft p-3 text-sm">
            {LISTENER_NOTE}
          </p>
        )}
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="title" className="block text-sm font-medium">
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          minLength={3}
          maxLength={LIMITS.title}
          placeholder={(cat && TITLE_PLACEHOLDERS[cat.slug]) ?? "Tea and a long chat"}
          className={field}
        />
      </div>

      {both ? (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="sr-only">Online or offline</legend>
          {(["offline", "online"] as const).map((m) => (
            <label key={m}>
              <input
                type="radio"
                name="mode"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="peer sr-only"
              />
              <span className={pill}>{m === "offline" ? "Meet in person" : "Online"}</span>
            </label>
          ))}
        </fieldset>
      ) : (
        <input type="hidden" name="mode" value={effectiveMode} />
      )}

      {cat?.slug === ONLINE_GAMES_SLUG && (
        <div className="space-y-2">
          <label htmlFor="gameName" className="block text-sm font-medium">
            Which game? <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id="gameName" name="gameName" maxLength={30} placeholder="Free Fire, PUBG Mobile, Valorant…" className={field} />
          <p className="text-sm text-muted">Share your in-game name in the chat, not here.</p>
        </div>
      )}

      {effectiveMode === "offline" && (
        <div className="space-y-2">
          <label htmlFor="areaId" className="block text-sm font-medium">
            Area in Dhaka <span className="font-normal text-muted">(optional)</span>
          </label>
          <select id="areaId" name="areaId" defaultValue={myArea ?? ""} className={field}>
            <option value="">No area</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <p className="text-sm text-muted">Choose the exact public place in the chat.</p>
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">When</legend>
        <div className="flex flex-wrap gap-2">
          {times.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="when"
                value={value}
                checked={when === value}
                onChange={() => setWhen(value)}
                className="peer sr-only"
              />
              <span className={pill}>{label}</span>
            </label>
          ))}
        </div>
        {when === "custom" && (
          <input type="datetime-local" name="custom" required min={minLocal} className={field} aria-label="Day and time" />
        )}
        <p className="text-sm text-muted">{whenHelp}</p>
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="maxPeople" className="block text-sm font-medium">
          Max people <span className="font-normal text-muted">(optional, including you)</span>
        </label>
        <input id="maxPeople" name="maxPeople" type="number" inputMode="numeric" min={2} max={20} className={field} />
      </div>

      <label className="flex min-h-11 items-start gap-3">
        <input type="checkbox" name="needsApproval" className="mt-1 size-5 shrink-0 accent-accent" />
        <span>
          <span className="block font-medium">Let me approve each person</span>
          <span className="block text-sm text-muted">People ask to join, and get into the chat only after you accept them.</span>
        </span>
      </label>

      <FormError message={state.error} />
      <SubmitButton pendingText="Posting…">Post plan</SubmitButton>
    </form>
  );
}
