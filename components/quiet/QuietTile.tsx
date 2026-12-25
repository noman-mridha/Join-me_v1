"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useLoginGate } from "@/components/auth/LoginGate";
import { quietTap, withdrawTap, type QuietState } from "@/lib/actions/quiet";

type Props = {
  categoryId: number;
  emoji: string | null;
  phrase: string;
  /** "now", "evening", "tomorrow" or "weekend", from the choice above the tiles. */
  freeFor: string;
  /** "offline" or "online". */
  mode: string;
  /** Area id for in person, or "" for any area. */
  areaId: string;
  tap: { id: string; matchId: string | null; endsLabel: string } | null;
  guest?: boolean;
  slug?: string;
  /** Others free for this right now. */
  free?: number;
  /** Plans open for this right now. */
  plans?: number;
};

function countLine(free: number, plans: number): string | null {
  const parts = [
    free > 0 ? `${free} ${free === 1 ? "other" : "others"} free` : null,
    plans > 0 ? `${plans} open ${plans === 1 ? "plan" : "plans"}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

const tile = "flex min-h-28 w-full flex-col items-start justify-between rounded-card border p-4 text-left";

function TapButton({
  emoji,
  phrase,
  note,
  popular,
}: {
  emoji: string | null;
  phrase: string;
  note: string | null;
  popular: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`${tile} border-line bg-surface shadow-sm transition active:scale-[0.99] disabled:opacity-60`}
    >
      <span className="flex w-full items-start justify-between gap-2">
        <span aria-hidden className="text-3xl">{emoji}</span>
        {popular && (
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">Popular now</span>
        )}
      </span>
      <span>
        <span className="block font-medium">{pending ? "Saving…" : `I'm free to ${phrase}`}</span>
        {note && <span className="mt-0.5 block text-xs text-muted">{note}</span>}
      </span>
    </button>
  );
}

/** One soft tile. A tile you tapped says "You're free" with when it ends, and Undo. */
export function QuietTile({
  categoryId,
  emoji,
  phrase,
  freeFor,
  mode,
  areaId,
  tap,
  guest = false,
  slug,
  free = 0,
  plans = 0,
}: Props) {
  const [state, action] = useActionState(quietTap, {} as QuietState);
  const { ask } = useLoginGate();

  if (guest) {
    return (
      <button type="button" onClick={() => ask("Log in to say you're free")} className={`${tile} border-line bg-surface shadow-sm`}>
        <span aria-hidden className="text-3xl">{emoji}</span>
        <span className="font-medium">I&apos;m free to {phrase}</span>
      </button>
    );
  }

  if (tap?.matchId) {
    return (
      <Link href={`/quiet/match/${tap.matchId}`} className={`${tile} border-accent bg-accent-soft`}>
        <span aria-hidden className="text-3xl">{emoji}</span>
        <span className="font-medium">Others are free too. See →</span>
      </Link>
    );
  }
  if (tap) {
    return (
      <div className={`${tile} border-dashed border-accent bg-surface`}>
        <span aria-hidden className="text-3xl opacity-70">{emoji}</span>
        <div>
          <p className="font-medium">You&apos;re free to {phrase}</p>
          <p className="text-sm text-muted">{tap.endsLabel}</p>
          {(free > 0 || plans > 0) && (
            <p className="mt-1 text-sm">
              {free > 0 && `${free} ${free === 1 ? "other is" : "others are"} free too. `}
              {plans > 0 && slug && (
                <Link href={`/?c=${slug}`} className="font-medium text-accent underline underline-offset-2">
                  See {plans} open {plans === 1 ? "plan" : "plans"}
                </Link>
              )}
            </p>
          )}
          <form action={withdrawTap}>
            <input type="hidden" name="tapId" value={tap.id} />
            <button className="-ml-1 min-h-11 px-1 text-sm text-muted underline">Undo</button>
          </form>
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-1">
      <input type="hidden" name="categoryId" value={categoryId} />
      <input type="hidden" name="freeFor" value={freeFor} />
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="areaId" value={areaId} />
      <TapButton emoji={emoji} phrase={phrase} note={countLine(free, plans)} popular={free > 0} />
      {state.error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{state.error}</p>}
    </form>
  );
}
