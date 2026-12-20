import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { getMe } from "@/lib/me";
import { friendlyTime } from "@/lib/time";
import { ListSkeleton } from "@/components/ui/Skeleton";

async function ChatList() {
  const { supabase, timeZone } = await getMe();
  const { data: chats } = await supabase.rpc("get_my_chats");
  if (!chats || chats.length === 0) {
    return (
      <EmptyState
        emoji="💬"
        title="No chats yet"
        text="When you join a plan, or someone joins yours, the chat shows up here."
      />
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
      {chats.map((c) => (
        <li key={c.id}>
          <Link href={`/chats/${c.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <span aria-hidden className="text-2xl">
              {c.emoji}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className={`truncate ${c.unread ? "font-semibold" : "font-medium"}`}>{c.title}</p>
                {c.last_at && <span className="shrink-0 text-xs text-muted">{friendlyTime(c.last_at, timeZone)}</span>}
              </div>
              <p className="truncate text-sm text-muted">
                {c.names ? `${c.names}: ` : ""}
                {c.last_body ?? "No messages yet"}
              </p>
            </div>
            {c.unread && (
              <span className="size-2.5 shrink-0 rounded-full bg-accent">
                <span className="sr-only">Unread</span>
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function ChatsPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Chats</h1>
      <Suspense fallback={<ListSkeleton label="Loading chats…" />}>
        <ChatList />
      </Suspense>
    </>
  );
}
