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
  /** "1 hour", "today" or "this week", from the choice above the tiles. */
  freeFor: string;
  tap: { id: string; matchId: string | null; endsLabel: string } | null;
  guest?: boolean;
};

const tile = "flex min-h-28 w-full flex-col items-start justify-between rounded-card border p-4 text-left";

function TapButton({ emoji, phrase }: { emoji: string | null; phrase: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`${tile} border-line bg-surface shadow-sm transition active:scale-[0.99] disabled:opacity-60`}
    >
      <span aria-hidden className="text-3xl">{emoji}</span>
      <span className="font-medium">{pending ? "Saving…" : `I'm free to ${phrase}`}</span>
    </button>
  );
}

/** One soft tile. A tile you tapped says "You're free" with when it ends, and Undo. */
export function QuietTile({ categoryId, emoji, phrase, freeFor, tap, guest = false }: Props) {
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
      <TapButton emoji={emoji} phrase={phrase} />
      {state.error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{state.error}</p>}
    </form>
  );
}
