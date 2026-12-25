import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { answerJoinRequest, confirmMetForm, sayMeetAgainForm } from "@/lib/actions/posts";
import { RemoveJoiner } from "@/components/plan/RemoveJoiner";

export type Joiner = {
  userId: string;
  firstName: string | null;
  avatarUrl: string | null;
  left: boolean;
  removed?: boolean;
  chatId: string | null;
};

export type Request = {
  userId: string;
  firstName: string | null;
  avatarUrl: string | null;
  verified?: boolean;
  work?: string | null;
  /** Their first profile answer, so the host can get a feel for them here. */
  answer?: { question: string; text: string } | null;
  /** What they share with the host. */
  common?: string[];
};

/** For the host only: people waiting for an answer, then everyone who joined, with a link to each chat. */
export function WhoJoined({
  joiners,
  requests = [],
  postId,
  canRemove = false,
  canConfirm = false,
  metIds = [],
  againIds = [],
}: {
  joiners: Joiner[];
  requests?: Request[];
  postId: string;
  canRemove?: boolean;
  /** The plan has happened, so the host can say who they met. */
  canConfirm?: boolean;
  /** People the host already said they met. */
  metIds?: string[];
  /** People the host privately said they'd meet again. */
  againIds?: string[];
}) {
  const inCount = joiners.filter((j) => !j.left).length;
  return (
    <section aria-labelledby="who-joined" className="rounded-card border border-line bg-surface p-4">
      <h2 id="who-joined" className="font-semibold">
        Who joined {inCount > 0 && <span className="font-normal text-muted">· {inCount}</span>}
      </h2>
      {requests.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-sm font-medium">Asked to join · {requests.length}</p>
          <ul className="divide-y divide-line">
            {requests.map((r) => (
              <li key={r.userId} className="space-y-2 py-3">
                <div className="flex items-center gap-3">
                  <Avatar url={r.avatarUrl} name={r.firstName} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {r.firstName ?? "Someone"}
                      {r.verified && <span className="ml-1.5 text-xs font-medium text-accent">✓ Verified</span>}
                    </p>
                    {r.work && <p className="text-sm text-muted">{r.work}</p>}
                  </div>
                </div>
                {r.answer && (
                  <figure className="rounded-card bg-accent-soft px-3 py-2">
                    <figcaption className="text-xs text-muted">{r.answer.question}</figcaption>
                    <blockquote className="text-sm">{r.answer.text}</blockquote>
                  </figure>
                )}
                {r.common && r.common.length > 0 && (
                  <p className="text-sm">
                    <span className="font-medium">You both like: </span>
                    {r.common.slice(0, 4).join(", ")}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/u/${r.userId}`}
                    className="flex min-h-11 items-center px-1 text-sm font-medium text-accent underline-offset-2 hover:underline"
                    aria-label={r.firstName ? `See ${r.firstName}'s full profile` : "See their full profile"}
                  >
                    See full profile
                  </Link>
                  <form action={answerJoinRequest} className="ml-auto flex gap-2">
                    <input type="hidden" name="postId" value={postId} />
                    <input type="hidden" name="userId" value={r.userId} />
                    <button
                      name="answer"
                      value="accept"
                      className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink"
                      aria-label={`Accept ${r.firstName ?? "this person"}`}
                    >
                      Accept
                    </button>
                    <button
                      name="answer"
                      value="decline"
                      className="min-h-11 rounded-full border border-line px-4 text-sm font-medium"
                      aria-label={`Decline ${r.firstName ?? "this person"}`}
                    >
                      Decline
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {joiners.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          {requests.length > 0 ? "Nobody is in yet." : "Nobody has joined yet. Share the plan to find people."}
        </p>
      ) : (
        <>
          {canConfirm && (
            <p className="mt-2 text-sm text-muted">
              Tap who you met. &quot;Meet again&quot; stays private: they only know if they say yes too.
            </p>
          )}
          <ul className="mt-3 divide-y divide-line">
            {joiners.map((j) => (
              <li key={j.userId} className="flex min-h-14 flex-wrap items-center gap-3 py-2">
                <Avatar url={j.avatarUrl} name={j.firstName} size={36} />
                <div className="min-w-0 flex-1">
                  {j.firstName ? (
                    <Link href={`/u/${j.userId}`} className="font-medium underline-offset-2 hover:underline">
                      {j.firstName}
                    </Link>
                  ) : (
                    <span className="font-medium">Someone</span>
                  )}
                  <p className="text-sm text-muted">{j.removed ? "Removed" : j.left ? "Left the plan" : "Joined"}</p>
                </div>
                {canRemove && !j.left && <RemoveJoiner postId={postId} userId={j.userId} name={j.firstName} />}
                {canConfirm &&
                  !j.left &&
                  !j.removed &&
                  (metIds.includes(j.userId) ? (
                    <span className="flex min-h-11 items-center px-2 text-sm font-medium text-accent">✓ Met</span>
                  ) : (
                    <form action={confirmMetForm}>
                      <input type="hidden" name="postId" value={postId} />
                      <input type="hidden" name="userId" value={j.userId} />
                      <button
                        className="min-h-11 rounded-full border border-line px-4 text-sm font-medium"
                        aria-label={`We met ${j.firstName ?? "this person"}`}
                      >
                        We met
                      </button>
                    </form>
                  ))}
                {canConfirm &&
                  !j.left &&
                  !j.removed &&
                  (againIds.includes(j.userId) ? (
                    <span className="flex min-h-11 items-center px-2 text-sm text-muted">You&apos;d meet again</span>
                  ) : (
                    <form action={sayMeetAgainForm}>
                      <input type="hidden" name="postId" value={postId} />
                      <input type="hidden" name="userId" value={j.userId} />
                      <button
                        className="min-h-11 rounded-full border border-line px-4 text-sm font-medium"
                        aria-label={`Meet ${j.firstName ?? "this person"} again. They only know if they say yes too.`}
                      >
                        Meet again
                      </button>
                    </form>
                  ))}
                {j.chatId && (
                  <Link
                    href={`/chats/${j.chatId}`}
                    className="flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-medium"
                    aria-label={`Chat with ${j.firstName ?? "this person"}`}
                  >
                    Chat
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
