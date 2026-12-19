"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { QUICK_REPLIES, LIMITS } from "@/lib/constants";
import { markChatRead, sendMessage, type ChatMessage } from "@/lib/actions/chat";
import { createClient } from "@/lib/supabase/client";
import { friendlyTime } from "@/lib/time";

type Props = {
  conversationId: string;
  me: string;
  names: Record<string, string>;
  initial: ChatMessage[];
  canMessage: boolean;
  isGroup: boolean;
  /** The viewer's time zone, so server and browser show the same times. */
  tz: string;
};

function addUnique(list: ChatMessage[], m: ChatMessage) {
  return list.some((x) => x.id === m.id) ? list : [...list, m].sort((a, b) => a.id - b.id);
}

export function ChatRoom({ conversationId, me, names, initial, canMessage, isGroup, tz }: Props) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  // New messages arrive live. Realtime applies the same row level security as everything else.
  useEffect(() => {
    const supabase = createClient();
    let active = true;
    const channel = supabase.channel(`chat:${conversationId}`);
    (async () => {
      await supabase.realtime.setAuth();
      if (!active) return;
      channel
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
          (payload) => {
            const m = payload.new as ChatMessage;
            setMessages((list) => addUnique(list, m));
            if (m.sender_id !== me) void markChatRead(conversationId);
          },
        )
        .subscribe();
    })();
    void markChatRead(conversationId);
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [conversationId, me]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function send(body: string) {
    const trimmed = body.trim();
    if (!trimmed || pending) return;
    setError(undefined);
    startTransition(async () => {
      const result = await sendMessage(conversationId, trimmed);
      if (result.error) setError(result.error);
      else if (result.message) {
        setMessages((list) => addUnique(list, result.message!));
        setText("");
      }
    });
  }

  return (
    <div className="flex flex-col">
      <ol aria-label="Messages" aria-live="polite" className="space-y-2 pb-4">
        {messages.length === 0 && (
          <li className="py-6 text-center text-muted">No messages yet. Say hi with a quick reply below.</li>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              {isGroup && !mine && <span className="px-2 text-xs text-muted">{names[m.sender_id] ?? "Someone"}</span>}
              <p
                className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 ${
                  mine ? "rounded-br-sm bg-accent text-accent-ink" : "rounded-bl-sm border border-line bg-surface"
                }`}
              >
                {m.body}
              </p>
              <span className="px-2 text-[11px] text-muted">{friendlyTime(m.created_at, tz)}</span>
            </li>
          );
        })}
        <div ref={endRef} />
      </ol>

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -mx-4 border-t border-line bg-bg/95 px-4 pb-2 pt-2 backdrop-blur">
        {canMessage ? (
          <>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2" aria-label="Quick replies">
              {QUICK_REPLIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={pending}
                  onClick={() => send(q)}
                  className="min-h-11 shrink-0 rounded-full border border-line bg-surface px-3 text-sm disabled:opacity-60"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(text);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="composer" className="sr-only">
                Message
              </label>
              <textarea
                id="composer"
                rows={1}
                value={text}
                maxLength={LIMITS.message}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(text);
                  }
                }}
                placeholder="Write a message"
                className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={pending || !text.trim()}
                className="min-h-11 rounded-2xl bg-accent px-4 font-semibold text-accent-ink disabled:opacity-50"
              >
                {pending ? "…" : "Send"}
              </button>
            </form>
            {error && (
              <p role="alert" className="pt-1 text-sm text-red-700">
                {error}
              </p>
            )}
          </>
        ) : (
          <p className="py-2 text-center text-sm text-muted">You can&apos;t send messages in this chat anymore.</p>
        )}
      </div>
    </div>
  );
}
