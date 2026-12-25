"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { QUICK_REPLIES, LIMITS } from "@/lib/constants";
import type { Starter } from "@/lib/profile";
import { markChatRead, sendMessage, type ChatMessage } from "@/lib/actions/chat";
import { createClient } from "@/lib/supabase/client";
import { checkMessage, readerWarning, senderWarning } from "@/lib/chat-safety";
import { friendlyTime } from "@/lib/time";
import { Sheet } from "@/components/ui/Sheet";
import { ReportForm } from "@/components/safety/ReportForm";

type Props = {
  conversationId: string;
  me: string;
  names: Record<string, string>;
  initial: ChatMessage[];
  canMessage: boolean;
  isGroup: boolean;
  /** The viewer's time zone, so server and browser show the same times. */
  tz: string;
  /** Questions from the other person's profile answers, until you send your first message. */
  starters?: Starter[];
};

function addUnique(list: ChatMessage[], m: ChatMessage) {
  return list.some((x) => x.id === m.id) ? list : [...list, m].sort((a, b) => a.id - b.id);
}

export function ChatRoom({ conversationId, me, names, initial, canMessage, isGroup, tz, starters = [] }: Props) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  /** A typed message that needs a second look before it goes out. */
  const [check, setCheck] = useState<{ body: string; warning: string } | null>(null);
  /** The message someone is reporting, if any. */
  const [reporting, setReporting] = useState<ChatMessage | null>(null);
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

  function send(body: string, confirmed = false) {
    const trimmed = body.trim();
    if (!trimmed || pending) return;
    setError(undefined);
    const warning = confirmed ? null : senderWarning(checkMessage(trimmed));
    if (warning) {
      setCheck({ body: trimmed, warning });
      return;
    }
    setCheck(null);
    startTransition(async () => {
      const result = await sendMessage(conversationId, trimmed);
      if (result.error) setError(result.error);
      else if (result.message) {
        setMessages((list) => addUnique(list, result.message!));
        // Keep anything typed while this one was sending.
        setText((t) => (t.trim() === trimmed ? "" : t));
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
          const caution = mine ? null : readerWarning(checkMessage(m.body));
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
              {caution && (
                <p role="note" className="mt-1 max-w-[80%] rounded-xl bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
                  ⚠️ {caution}
                </p>
              )}
              <span className="flex items-center gap-2 px-2 text-[11px] text-muted">
                {friendlyTime(m.created_at, tz)}
                {!mine && (
                  <button
                    type="button"
                    onClick={() => setReporting(m)}
                    className="relative underline-offset-2 hover:underline before:absolute before:-inset-x-2 before:-inset-y-4 before:content-['']"
                    aria-label={`Report this message from ${names[m.sender_id] ?? "this person"}`}
                  >
                    Report
                  </button>
                )}
              </span>
            </li>
          );
        })}
        <div ref={endRef} />
      </ol>

      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] lg:bottom-0 -mx-4 lg:mx-0 lg:px-0 border-t border-line bg-bg/95 px-4 pb-2 pt-2 backdrop-blur">
        {canMessage ? (
          <>
            {starters.length > 0 && !messages.some((m) => m.sender_id === me) && (
              <div className="mb-2 space-y-1">
                <p className="text-xs text-muted">From their profile</p>
                <div className="flex flex-wrap gap-2">
                  {starters.map((st) => (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => setText(st.text)}
                      className="min-h-11 rounded-full bg-accent-soft px-3 text-left text-sm"
                      aria-label={`${st.label}. Puts a message in the box for you to edit.`}
                    >
                      💬 {st.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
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
            {check && (
              <div role="alertdialog" aria-label="Check your message" className="mb-2 rounded-card border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-amber-900 dark:text-amber-200">
                <p>{check.warning}</p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCheck(null)}
                    className="min-h-11 flex-1 rounded-card border border-line bg-surface font-medium text-ink"
                  >
                    Edit message
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => send(check.body, true)}
                    className="min-h-11 flex-1 rounded-card bg-accent font-semibold text-accent-ink disabled:opacity-60"
                  >
                    Send anyway
                  </button>
                </div>
              </div>
            )}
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
              <p role="alert" className="pt-1 text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
          </>
        ) : (
          <p className="py-2 text-center text-sm text-muted">You can&apos;t send messages in this chat anymore.</p>
        )}
      </div>

      <Sheet open={reporting !== null} onClose={() => setReporting(null)} title="Report this message">
        {reporting && (
          <ReportForm
            key={reporting.id}
            member={{ id: reporting.sender_id, first_name: names[reporting.sender_id] ?? null }}
            conversationId={conversationId}
            message={{ id: reporting.id, body: reporting.body }}
            onDone={() => setReporting(null)}
          />
        )}
      </Sheet>
    </div>
  );
}
