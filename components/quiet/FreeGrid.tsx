"use client";

import { useState, useSyncExternalStore } from "react";
import { QuietTile } from "@/components/quiet/QuietTile";
import { FREE_FOR, type FreeFor } from "@/lib/constants";

type Category = { id: number; slug: string; emoji: string | null; quiet_phrase: string };
type Tap = { id: string; matchId: string | null; endsLabel: string };
type Counts = Record<number, { free: number; plans: number }>;

const chip =
  "flex min-h-11 items-center justify-center rounded-full border border-line bg-surface px-3 text-sm peer-checked:border-accent peer-checked:bg-accent peer-checked:font-semibold peer-checked:text-accent-ink peer-focus-visible:ring-2 peer-focus-visible:ring-accent";

/** When and how you're free, then your activities first and the rest under More. */
export function FreeGrid({
  categories,
  taps,
  counts = {},
  mine = [],
  areas,
  homeArea = null,
  guest = false,
}: {
  categories: Category[];
  taps: Record<number, Tap>;
  /** How many others are free, and how many plans are open, for each activity. */
  counts?: Counts;
  /** Activities picked on your profile, shown first. */
  mine?: number[];
  areas: { id: number; name: string }[];
  /** Your profile's area, picked for you when you choose In person. */
  homeArea?: number | null;
  guest?: boolean;
}) {
  const [freeFor, setFreeFor] = useState<FreeFor>("now");
  const [mode, setMode] = useState<"offline" | "online">("offline");
  const [areaId, setAreaId] = useState<string>(homeArea ? String(homeArea) : "");
  const when = FREE_FOR.find((f) => f.value === freeFor);
  // After 10 PM on your phone, "This evening" is over. False on the server, so the first draw matches.
  const late = useSyncExternalStore(
    subscribeNothing,
    () => new Date().getHours() >= 22,
    () => false,
  );

  const first = categories.filter((c) => mine.includes(c.id));
  const rest = categories.filter((c) => !mine.includes(c.id));
  const tile = (c: Category) => (
    <QuietTile
      key={c.id}
      categoryId={c.id}
      emoji={c.emoji}
      phrase={c.quiet_phrase}
      freeFor={freeFor}
      mode={mode}
      areaId={mode === "offline" ? areaId : ""}
      tap={taps[c.id] ?? null}
      guest={guest}
      slug={c.slug}
      free={counts[c.id]?.free ?? 0}
      plans={counts[c.id]?.plans ?? 0}
    />
  );

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">When are you free?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FREE_FOR.map((f) => (
            <label key={f.value} className="cursor-pointer">
              <input
                type="radio"
                name="freeFor-choice"
                value={f.value}
                checked={freeFor === f.value}
                disabled={late && f.value === "evening"}
                onChange={() => setFreeFor(f.value)}
                className="peer sr-only"
              />
              <span className={`${chip} peer-disabled:opacity-40`}>{f.label}</span>
            </label>
          ))}
        </div>
        {when && (
          <p className="mt-1 text-xs text-muted">
            {late && freeFor === "evening" ? "It's late for this evening. Try Now or Tomorrow." : when.ends}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">How?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { value: "offline", label: "In person" },
              { value: "online", label: "Online" },
            ] as const
          ).map((m) => (
            <label key={m.value} className="cursor-pointer">
              <input
                type="radio"
                name="mode-choice"
                value={m.value}
                checked={mode === m.value}
                onChange={() => setMode(m.value)}
                className="peer sr-only"
              />
              <span className={chip}>{m.label}</span>
            </label>
          ))}
        </div>
        {mode === "offline" && !guest && (
          <div className="mt-2">
            <label htmlFor="free-area" className="sr-only">
              Area
            </label>
            <select
              id="free-area"
              value={areaId}
              onChange={(e) => setAreaId(e.target.value)}
              className="min-h-11 w-full rounded-card border border-line bg-surface px-3 text-sm"
            >
              <option value="">Any area in Dhaka</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  Near {a.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">People near you are matched first. You choose the exact place in the chat.</p>
          </div>
        )}
      </fieldset>

      {first.length > 0 ? (
        <>
          <h2 className="font-semibold">Your activities</h2>
          <div className="grid grid-cols-2 gap-3">{first.map(tile)}</div>
          <h2 className="pt-2 font-semibold">More</h2>
          <div className="grid grid-cols-2 gap-3">{rest.map(tile)}</div>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">{rest.map(tile)}</div>
      )}
    </div>
  );
}

function subscribeNothing() {
  return () => {};
}
