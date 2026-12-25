"use client";

import { useState } from "react";
import { QuietTile } from "@/components/quiet/QuietTile";
import { FREE_FOR, type FreeFor } from "@/lib/constants";

type Category = { id: number; slug: string; emoji: string | null; quiet_phrase: string };
type Counts = Record<number, { free: number; plans: number }>;
type Tap = { id: string; matchId: string | null; endsLabel: string };

/** "How long are you free?" then one tile per activity. */
export function FreeGrid({
  categories,
  taps,
  counts = {},
  guest = false,
}: {
  categories: Category[];
  taps: Record<number, Tap>;
  /** How many others are free, and how many plans are open, for each activity. */
  counts?: Counts;
  guest?: boolean;
}) {
  const [freeFor, setFreeFor] = useState<FreeFor>("today");
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">How long are you free?</legend>
        <div className="grid grid-cols-3 rounded-full border border-line bg-surface p-1 text-sm">
          {FREE_FOR.map((f) => (
            <label key={f.value} className="cursor-pointer">
              <input
                type="radio"
                name="freeFor-choice"
                value={f.value}
                checked={freeFor === f.value}
                onChange={() => setFreeFor(f.value)}
                className="peer sr-only"
              />
              <span className="flex min-h-10 items-center justify-center rounded-full text-muted peer-checked:bg-accent peer-checked:font-semibold peer-checked:text-accent-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                {f.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        {categories.map((c) => (
          <QuietTile
            key={c.id}
            categoryId={c.id}
            emoji={c.emoji}
            phrase={c.quiet_phrase}
            freeFor={freeFor}
            tap={taps[c.id] ?? null}
            guest={guest}
            slug={c.slug}
            free={counts[c.id]?.free ?? 0}
            plans={counts[c.id]?.plans ?? 0}
          />
        ))}
      </div>
    </div>
  );
}
