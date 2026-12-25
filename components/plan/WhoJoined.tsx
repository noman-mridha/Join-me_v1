import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { answerJoinRequest } from "@/lib/actions/posts";
import { RemoveJoiner } from "@/components/plan/RemoveJoiner";

export type Joiner = {
  userId: string;
  firstName: string | null;
  avatarUrl: string | null;
  left: boolean;
  removed?: boolean;
  chatId: string | null;
};

export type Request = { userId: string; firstName: string | null; avatarUrl: string | null };

/** For the host only: people waiting for an answer, then everyone who joined, with a link to each chat. */
export function WhoJoined({
  joiners,
  requests = [],
  postId,
  canRemove = false,
}: {
  joiners: Joiner[];
  requests?: Request[];
  postId: string;
  canRemove?: boolean;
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
              <li key={r.userId} className="flex min-h-14 flex-wrap items-center gap-3 py-2">
                <Avatar url={r.avatarUrl} name={r.firstName} size={36} />
                <Link href={`/u/${r.userId}`} className="min-w-0 flex-1 font-medium underline-offset-2 hover:underline">
                  {r.firstName ?? "Someone"}
                </Link>
                <form action={answerJoinRequest} className="flex gap-2">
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
      )}
    </section>
  );
}
