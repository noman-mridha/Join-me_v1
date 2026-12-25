import Link from "next/link";
import { LoginButton } from "@/components/auth/LoginGate";
import { JoinButton } from "@/components/feed/JoinButton";
import { SafetyMenu } from "@/components/safety/SafetyMenu";
import { planTime } from "@/lib/time";
import { Avatar } from "@/components/ui/Avatar";

export type FeedPost = {
  id: string;
  title: string;
  emoji: string | null;
  category_name: string;
  category_slug?: string;
  mode: "online" | "offline";
  area_name: string | null;
  starts_at: string;
  time_kind?: string | null;
  host_id?: string;
  host_first_name?: string | null;
  host_avatar_url?: string | null;
  host_is_verified?: boolean;
  joined_count: number;
  i_joined?: boolean;
  game_name?: string | null;
  needs_approval?: boolean;
  is_full?: boolean;
};

/** Leads with the activity, not a face. */
export function PostCard({
  post,
  me,
  chatId,
  guest = false,
  tz,
}: {
  tz: string;
  post: FeedPost;
  me?: string;
  chatId?: string;
  guest?: boolean;
}) {
  const mine = !guest && post.host_id === me;
  return (
    <article className="rounded-card border border-line bg-surface p-4 shadow-sm">
      <div className="flex items-start gap-3">
        {post.category_slug ? (
          <Link href={`/a/${post.category_slug}`} aria-label={`More ${post.category_name} plans`} className="text-3xl leading-none">
            <span aria-hidden>{post.emoji}</span>
          </Link>
        ) : (
          <span aria-hidden className="text-3xl leading-none">
            {post.emoji}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold leading-snug">
            <Link href={`/p/${post.id}`} className="underline-offset-2 hover:underline">
              {post.title}
            </Link>
          </h2>
          <p className="mt-1 text-sm text-muted">
            {guest ? (
              post.category_slug ? (
                <Link href={`/a/${post.category_slug}`} className="underline-offset-2 hover:underline">
                  {post.category_name}
                </Link>
              ) : (
                post.category_name
              )
            ) : mine ? (
              "Your plan"
            ) : (
              <Link href={`/u/${post.host_id}`} className="inline-flex items-center gap-1.5 align-middle underline-offset-2 hover:underline">
                <Avatar url={post.host_avatar_url ?? null} name={post.host_first_name ?? null} size={24} />
                {post.host_first_name}
                {post.host_is_verified && <span className="ml-1 text-accent">✓ Verified</span>}
              </Link>
            )}
            {" · "}
            {post.mode === "online" ? (post.game_name ? `Online · ${post.game_name}` : "Online") : (post.area_name ?? "In person")}
          </p>
          <p className="mt-0.5 text-sm">
            <span className="font-medium">{planTime(post.starts_at, post.time_kind, tz)}</span>
            <span className="text-muted"> · {post.joined_count} joined</span>
          </p>
        </div>
        {!guest && !mine && post.host_id && (
          <SafetyMenu
            member={{ id: post.host_id, first_name: post.host_first_name ?? null }}
            postId={post.id}
            label="Plan options"
          />
        )}
      </div>
      <div className="mt-4">
        {guest && post.is_full ? (
          <LoginButton
            label="Full · Join the waiting list"
            reason="Log in to join the waiting list"
            next={`/p/${post.id}`}
            className="min-h-12 w-full rounded-card border border-line px-4 font-medium"
          />
        ) : guest ? (
          <LoginButton
            label={post.needs_approval ? "Ask to join" : "Join"}
            reason={post.needs_approval ? "Log in to ask the host" : "Log in to join this plan"}
            joinPostId={post.id}
            className="min-h-12 w-full rounded-card bg-accent px-4 font-semibold text-accent-ink shadow-sm"
          />
        ) : mine ? (
          <Link href="/chats" className="flex min-h-12 items-center justify-center rounded-card border border-line font-medium">
            See chats
          </Link>
        ) : post.i_joined && chatId ? (
          <Link
            href={`/chats/${chatId}`}
            className="flex min-h-12 items-center justify-center rounded-card border border-accent font-semibold text-accent"
          >
            Open chat
          </Link>
        ) : post.is_full ? (
          <Link href={`/p/${post.id}`} className="flex min-h-12 items-center justify-center rounded-card border border-line font-medium">
            Full · See waiting list
          </Link>
        ) : (
          <JoinButton postId={post.id} label={post.needs_approval ? "Ask to join" : "Join"} />
        )}
      </div>
    </article>
  );
}
