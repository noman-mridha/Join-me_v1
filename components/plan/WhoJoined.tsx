import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";

export type Joiner = {
  userId: string;
  firstName: string | null;
  avatarUrl: string | null;
  left: boolean;
  chatId: string | null;
};

/** For the host only: everyone who joined this plan, with a link to each chat. */
export function WhoJoined({ joiners }: { joiners: Joiner[] }) {
  const inCount = joiners.filter((j) => !j.left).length;
  return (
    <section aria-labelledby="who-joined" className="rounded-card border border-line bg-surface p-4">
      <h2 id="who-joined" className="font-semibold">
        Who joined {inCount > 0 && <span className="font-normal text-muted">· {inCount}</span>}
      </h2>
      {joiners.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Nobody has joined yet. Share the plan to find people.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {joiners.map((j) => (
            <li key={j.userId} className="flex min-h-14 items-center gap-3 py-2">
              <Avatar url={j.avatarUrl} name={j.firstName} size={36} />
              <div className="min-w-0 flex-1">
                {j.firstName ? (
                  <Link href={`/u/${j.userId}`} className="font-medium underline-offset-2 hover:underline">
                    {j.firstName}
                  </Link>
                ) : (
                  <span className="font-medium">Someone</span>
                )}
                <p className="text-sm text-muted">{j.left ? "Left the plan" : "Joined"}</p>
              </div>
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
