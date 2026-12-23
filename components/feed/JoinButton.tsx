"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { takePendingJoin } from "@/lib/pending-join";
import { joinPost, type JoinState } from "@/lib/actions/posts";
import { SubmitButton } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";

const KEY = "jm_join_tips_seen";

function tipsSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true; // storage blocked: don't stand in the way of joining
  }
}

const TIPS = [
  { title: "Meet in a public place", text: "Pick a café, park or club. Don't go to someone's home on a first meeting." },
  { title: "Tell someone you trust", text: "Share where you're going and when. The plan page has a button for this." },
  { title: "Never send money or codes", text: "Nobody on Join Me needs your money, passwords or login codes." },
];

export function JoinButton({ postId, label = "Join" }: { postId: string; label?: string }) {
  const [state, action] = useActionState(joinPost, {} as JoinState);
  const form = useRef<HTMLFormElement>(null);
  const [tipsOpen, setTipsOpen] = useState(false);

  function start() {
    if (tipsSeen()) form.current?.requestSubmit();
    else setTipsOpen(true);
  }

  // Back from logging in after tapping Join: carry on with the Join.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.pathname !== `/p/${postId}` || url.searchParams.get("join") !== "1") return;
    url.searchParams.delete("join");
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
    if (!takePendingJoin(postId)) return;
    window.setTimeout(start, 0);
  }, [postId]);

  function joinAfterTips() {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setTipsOpen(false);
    form.current?.requestSubmit();
  }

  return (
    <>
      <form
        ref={form}
        action={action}
        onSubmit={(e) => {
          // The tips show once, before the first Join on this device.
          if (!tipsSeen()) {
            e.preventDefault();
            setTipsOpen(true);
          }
        }}
        className="space-y-2"
      >
        <input type="hidden" name="postId" value={postId} />
        {state.requested ? (
          <p role="status" className="rounded-card bg-accent-soft p-4 text-center text-sm">
            Request sent. You&apos;ll get a notice when the host answers.
          </p>
        ) : (
          <SubmitButton pendingText={label === "Join" ? "Joining…" : "Sending…"}>{label}</SubmitButton>
        )}
        {state.error && <p className="text-center text-sm text-red-700 dark:text-red-300">{state.error}</p>}
      </form>
      <Sheet open={tipsOpen} onClose={() => setTipsOpen(false)} title="Before you join">
        <div className="space-y-4">
          <ol className="space-y-3">
            {TIPS.map((t, i) => (
              <li key={t.title} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent">
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium">{t.title}</p>
                  <p className="text-sm text-muted">{t.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted">
            If anything feels wrong, use Report. Read the full{" "}
            <Link href="/rules" className="text-accent underline">
              community rules
            </Link>
            .
          </p>
          <button
            type="button"
            onClick={joinAfterTips}
            className="min-h-12 w-full rounded-card bg-accent px-4 font-semibold text-accent-ink"
          >
            Got it, join
          </button>
        </div>
      </Sheet>
    </>
  );
}
