import Link from "next/link";
import { Suspense } from "react";
import { ChatMenu } from "@/components/chat/ChatMenu";
import { ChatRoom } from "@/components/chat/ChatRoom";
import { SafetyBanner } from "@/components/chat/SafetyBanner";
import { LeavePlan } from "@/components/plan/LeavePlan";
import { TellSomeone } from "@/components/safety/TellSomeone";
import { tellSomeoneText } from "@/lib/tell-someone";
import { EmptyState } from "@/components/ui/EmptyState";
import { confirmPlan } from "@/lib/actions/chat";
import { getMe } from "@/lib/me";
import { planTime } from "@/lib/time";
import { chatStarters, readPrompts, type Starter } from "@/lib/profile";

type ChatInfo = {
  id: string;
  kind: "join" | "quiet_match";
  title: string;
  emoji: string | null;
  mode: "online" | "offline";
  starts_at: string | null;
  time_kind?: string | null;
  game?: string | null;
  post_status?: "active" | "cancelled" | null;
  post_over?: boolean | null;
  area: string | null;
  post_id: string | null;
  host_id: string | null;
  join_user_id: string | null;
  join_status: "joined" | "confirmed" | "left" | null;
  blocked: boolean;
  can_message: boolean;
  members: { id: string; first_name: string | null; is_verified: boolean }[];
};

async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId, timeZone } = await getMe();
  const { data } = await supabase.rpc("get_chat", { p_id: id });
  const chat = data as ChatInfo | null;
  if (!chat || chat.blocked) {
    return (
      <>
        <EmptyState emoji="💬" title="This chat isn't available" text="It may have been closed. Your other chats are still here." />
        <Link href="/chats" className="mt-4 block text-center text-muted underline">
          Back to chats
        </Link>
      </>
    );
  }

  const { data: rows } = await supabase
    .from("messages")
    .select("id, sender_id, body, created_at")
    .eq("conversation_id", id)
    .order("id", { ascending: false })
    .limit(100);
  const messages = (rows ?? []).reverse();
  const names = Object.fromEntries(chat.members.map((m) => [m.id, m.first_name ?? "Someone"]));
  // In a one-to-one chat, ideas to start from the other person's profile answers.
  const others = chat.members.filter((m) => m.id !== userId);
  let starters: Starter[] = [];
  if (others.length === 1 && !messages.some((m) => m.sender_id === userId)) {
    const { data: them } = await supabase.from("profiles").select("prompts").eq("id", others[0].id).maybeSingle();
    starters = chatStarters(others[0].first_name ?? "there", readPrompts(them?.prompts));
  }
  const isHost = chat.host_id === userId;
  const joiner = chat.members.find((m) => m.id === chat.join_user_id);
  const who = chat.members.map((m) => m.first_name).join(", ");

  return (
    <div className="space-y-3">
      <header className="flex items-start gap-3">
        <Link href="/chats" aria-label="Back to chats" className="-ml-2 flex size-11 shrink-0 items-center justify-center text-xl">
          ←
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-semibold leading-snug">
            <span aria-hidden>{chat.emoji} </span>
            {chat.title}
          </h1>
          <p className="text-sm text-muted">
            {`With ${who}`}
            {chat.starts_at && ` · ${planTime(chat.starts_at, chat.time_kind, timeZone)}`}
            {chat.mode === "online" ? (chat.game ? ` · Online · ${chat.game}` : " · Online") : chat.area ? ` · ${chat.area}` : chat.kind === "join" ? " · In person" : ""}
          </p>
        </div>
        <ChatMenu members={chat.members} conversationId={chat.id} />
      </header>

      {chat.mode === "offline" && <SafetyBanner conversationId={chat.id} />}
      {chat.mode === "offline" && chat.post_status !== "cancelled" && chat.join_status !== "left" && (
        <TellSomeone
          text={tellSomeoneText({
            title: chat.title,
            names: chat.members.map((m) => m.first_name),
            startsAt: chat.starts_at,
            timeKind: chat.time_kind,
            area: chat.area,
            tz: timeZone,
          })}
          path={chat.post_id ? `/p/${chat.post_id}` : null}
        />
      )}

      {chat.kind === "join" && chat.post_status === "cancelled" && (
        <p className="rounded-card bg-bg p-3 text-sm">{isHost ? "You cancelled this plan." : "The host cancelled this plan."}</p>
      )}
      {chat.kind === "join" && chat.join_status === "left" && (
        <p className="rounded-card bg-bg p-3 text-sm">
          {isHost ? `${joiner?.first_name ?? "They"} left this plan.` : "You left this plan."}
          {!isHost && chat.post_id && chat.post_status === "active" && !chat.post_over && (
            <>
              {" "}
              <Link href={`/p/${chat.post_id}`} className="underline">
                Join again
              </Link>
            </>
          )}
        </p>
      )}

      {chat.kind === "join" && isHost && joiner && chat.post_id && chat.post_status !== "cancelled" && (
        chat.join_status === "joined" ? (
          <form action={confirmPlan} className="flex items-center gap-3 rounded-card border border-line bg-surface p-3">
            <input type="hidden" name="postId" value={chat.post_id} />
            <input type="hidden" name="userId" value={joiner.id} />
            <input type="hidden" name="conversationId" value={chat.id} />
            <p className="flex-1 text-sm">Happy to meet {joiner.first_name}?</p>
            <button className="min-h-11 rounded-card bg-accent px-4 font-semibold text-accent-ink">Confirm plan</button>
          </form>
        ) : chat.join_status === "confirmed" ? (
          <p className="rounded-card bg-accent-soft p-3 text-sm">You confirmed the plan with {joiner.first_name}. ✓</p>
        ) : null
      )}
      {chat.kind === "join" && !isHost && chat.join_status === "confirmed" && (
        <p className="rounded-card bg-accent-soft p-3 text-sm">The host confirmed the plan. ✓</p>
      )}
      {chat.kind === "join" && !isHost && chat.join_status === "joined" && chat.post_status === "active" && !chat.post_over && (
        <p className="rounded-card bg-bg p-3 text-sm">
          You&apos;re in. Agree the details here, then{" "}
          {chat.members.find((m) => m.id !== chat.join_user_id)?.first_name ?? "the host"} will confirm the plan.
        </p>
      )}

      {chat.kind === "join" && !isHost && chat.post_id && chat.post_status === "active" && !chat.post_over &&
        (chat.join_status === "joined" || chat.join_status === "confirmed") && (
          <LeavePlan postId={chat.post_id} back={`/chats/${chat.id}`} />
        )}

      <ChatRoom
        conversationId={chat.id}
        me={userId}
        names={names}
        initial={messages}
        canMessage={chat.can_message}
        isGroup={chat.kind === "quiet_match"}
        tz={timeZone}
        starters={starters}
      />
    </div>
  );
}

export default function ChatPage({ params }: PageProps<"/chats/[id]">) {
  return (
    <Suspense fallback={<p className="mt-8 text-center text-muted">Opening chat…</p>}>
      <Chat params={params} />
    </Suspense>
  );
}
