"use client";

import { useSyncExternalStore, useState } from "react";

const KEY = "jm_banner_hidden";
const subscribe = () => () => {};

/** Gentle public-place reminder on offline plans. Dismissible per chat. */
export function SafetyBanner({ conversationId }: { conversationId: string }) {
  const storedHidden = useSyncExternalStore(
    subscribe,
    () => (localStorage.getItem(KEY) ?? "").split(",").includes(conversationId),
    () => false,
  );
  const [hidden, setHidden] = useState(false);
  if (storedHidden || hidden) return null;

  function dismiss() {
    const list = (localStorage.getItem(KEY) ?? "").split(",").filter(Boolean);
    localStorage.setItem(KEY, [...list, conversationId].slice(-50).join(","));
    setHidden(true);
  }

  return (
    <div role="note" className="flex items-start gap-3 rounded-card border border-accent/40 bg-accent-soft p-3 text-sm">
      <span aria-hidden className="text-lg leading-none">🛡️</span>
      <p className="flex-1">
        Meet in a public place like a park, tea stall or café. Tell a friend where you&apos;re going.
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Hide this reminder"
        className="-m-2 flex size-11 items-center justify-center text-muted"
      >
        ✕
      </button>
    </div>
  );
}
