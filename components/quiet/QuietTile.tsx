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
  tap: { id: string; matchId: string | null } | null;
  guest?: boolean;
};

function TapButton({ emoji, phrase }: { emoji: string | null; phrase: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex min-h-28 w-full flex-col items-start justify-between rounded-card border border-line bg-surface p-4 text-left shadow-sm transition active:scale-[0.99] disabled:opacity-60"
    >
      <span aria-hidden className="text-3xl">{emoji}</span>
      <span className="font-medium">{pending ? "Tapping…" : `I'm free to ${phrase} tonight`}</span>
    </button>
  );
}

/** One soft tile. Tapped tiles say "Waiting quietly…" with Undo. */
export function QuietTile({ categoryId, emoji, phrase, tap, guest = false }: Props) {
  const [state, action] = useActionState(quietTap, {} as QuietState);
  const { ask } = useLoginGate();

  if (guest) {
    return (
      <button
        type="button"
        onClick={() => ask("Log in to tap quietly")}
        className="flex min-h-28 w-full flex-col items-start justify-between rounded-card border border-line bg-surface p-4 text-left shadow-sm"
      >
        <span aria-hidden className="text-3xl">{emoji}</span>
        <span className="font-medium">I&apos;m free to {phrase} tonight</span>
      </button>
    );
  }

  if (tap?.matchId) {
    return (
      <Link
        href={`/quiet/match/${tap.matchId}`}
        className="flex min-h-28 flex-col items-start justify-between rounded-card border border-accent bg-accent-soft p-4"
      >
        <span aria-hidden className="text-3xl">{emoji}</span>
        <span className="font-medium">People nearby are free too. See →</span>
      </Link>
    );
  }
  if (tap) {
    return (
      <div className="flex min-h-28 flex-col items-start justify-between rounded-card border border-dashed border-accent bg-surface p-4">
        <span aria-hidden className="text-3xl opacity-70">{emoji}</span>
        <div>
          <p className="font-medium">Waiting quietly…</p>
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
      <TapButton emoji={emoji} phrase={phrase} />
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
