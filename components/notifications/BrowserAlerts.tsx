"use client";

import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** A polite, opt-in button. We never ask for permission on our own. */
export function BrowserAlerts() {
  const initial = useSyncExternalStore(
    subscribe,
    () => (typeof Notification === "undefined" ? "unsupported" : Notification.permission),
    () => "unsupported",
  );
  const [permission, setPermission] = useState<string | null>(null);
  const state = permission ?? initial;
  if (state !== "default") return null;

  return (
    <div className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 text-sm">
      <p className="flex-1">Want a pop-up when something new happens while Join Me is open?</p>
      <button
        type="button"
        onClick={async () => setPermission(await Notification.requestPermission())}
        className="min-h-11 rounded-card border border-accent px-3 font-medium text-accent"
      >
        Turn on
      </button>
    </div>
  );
}
