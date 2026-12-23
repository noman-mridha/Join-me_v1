"use client";

import { useState } from "react";

/** Opens the phone's share menu; on computers, copies the link instead. */
export function ShareButton({
  title,
  path,
  text,
  label = "Share this plan",
}: {
  title: string;
  path: string;
  /** The message sent with the link. */
  text?: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: `${title} · Join Me`, text: text ?? `Join me: ${title}`, url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-card border border-line bg-surface font-medium"
    >
      <span aria-hidden>↗</span>
      <span aria-live="polite">{copied ? "Link copied" : label}</span>
    </button>
  );
}
