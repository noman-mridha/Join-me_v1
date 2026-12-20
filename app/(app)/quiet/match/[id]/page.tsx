import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { respondMatch } from "@/lib/actions/quiet";
import { getMe } from "@/lib/me";
import { ListSkeleton } from "@/components/ui/Skeleton";

type Match = {
  id: string;
  status: "pending" | "confirmed" | "cancelled";
  expired: boolean;
  emoji: string | null;
  phrase: string;
  area: string | null;
  people_count: number;
  my_answer: "pending" | "yes" | "no";
  conversation_id: string | null;
};

const WORDS = ["", "One", "Two", "Three", "Four"];

async function MatchCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await getMe();
  const { data } = await supabase.rpc("get_quiet_match", { p_match_id: id });
  const m = data as Match | null;
  if (!m) return <EmptyState emoji="🤫" title="This match isn't available" text="It may have ended. You can say you're free again any time." />;

  const headline = `${WORDS[m.people_count] ?? m.people_count} people are free to ${m.phrase}.`;
  const card = "rounded-card border border-line bg-surface p-6 text-center shadow-sm";

  if (m.status === "confirmed" && m.conversation_id) {
    return (
      <div className={card}>
        <div aria-hidden className="text-5xl">🎉</div>
        <h1 className="mt-3 text-xl font-semibold">Everyone said yes!</h1>
        <p className="mt-1 text-muted">Say hi and agree on a time. If you meet in person, pick a public place.</p>
        <Link href={`/chats/${m.conversation_id}`} className="mt-5 flex min-h-12 items-center justify-center rounded-card bg-accent font-semibold text-accent-ink">
          Open group chat
        </Link>
      </div>
    );
  }
  if (m.status === "cancelled" || m.expired) {
    return (
      <div className={card}>
        <div aria-hidden className="text-5xl">🌙</div>
        <h1 className="mt-3 text-xl font-semibold">Not this time</h1>
        <p className="mt-1 text-muted">
          {m.my_answer === "no"
            ? "No problem. Maybe another time."
            : "This group didn't come together this time. You are still marked as free, and we'll let you know if others join."}
        </p>
        <Link href="/quiet" className="mt-5 flex min-h-12 items-center justify-center rounded-card border border-line font-medium">
          Back to I&apos;m free
        </Link>
      </div>
    );
  }
  if (m.my_answer === "yes") {
    return (
      <div className={card}>
        <div aria-hidden className="text-5xl">{m.emoji}</div>
        <h1 className="mt-3 text-xl font-semibold">{headline}</h1>
        <p className="mt-3 text-lg">Waiting for the others…</p>
        <p className="mt-1 text-sm text-muted">We&apos;ll let you know as soon as everyone has answered.</p>
      </div>
    );
  }
  return (
    <form action={respondMatch} className={card}>
      <input type="hidden" name="matchId" value={m.id} />
      <div aria-hidden className="text-5xl">{m.emoji}</div>
      <h1 className="mt-3 text-xl font-semibold">{headline}</h1>
      <p className="mt-1 text-muted">Want to connect?</p>
      <div className="mt-5 space-y-2">
        <button name="answer" value="yes" className="min-h-12 w-full rounded-card bg-accent font-semibold text-accent-ink">
          Yes, let&apos;s connect
        </button>
        <button name="answer" value="no" className="min-h-12 w-full rounded-card border border-line font-medium">
          Not this time
        </button>
      </div>
      <p className="mt-4 text-sm text-muted">Names stay hidden until everyone says yes. If anyone says no, nobody is told who.</p>
    </form>
  );
}

export default function QuietMatchPage({ params }: PageProps<"/quiet/match/[id]">) {
  return (
    <Suspense fallback={<ListSkeleton rows={2} />}>
      <MatchCard params={params} />
    </Suspense>
  );
}
