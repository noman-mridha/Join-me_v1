"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

const VISITS = "jm_visits";
const COUNTED = "jm_visit_counted";
/** Visits before this session, fixed for the whole session. */
const BEFORE = "jm_visits_before";
const DISMISSED = "jm_install_dismissed";
const HIDE_DAYS = 30;

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const noSubscribe = () => () => {};

/** True on a second or later visit, when the app isn't installed and the bar wasn't closed lately. */
function eligibleNow(): boolean {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return false;
  const dismissedAt = Number(localStorage.getItem(DISMISSED) ?? 0);
  if (dismissedAt && Date.now() - dismissedAt < HIDE_DAYS * 24 * 60 * 60 * 1000) return false;
  return Number(sessionStorage.getItem(BEFORE) ?? localStorage.getItem(VISITS) ?? 0) >= 1;
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/** "Add Join Me to your home screen", shown from the second visit on. Never in chats. */
export function InstallPrompt() {
  const pathname = usePathname();
  const eligible = useSyncExternalStore(noSubscribe, eligibleNow, () => false);
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [closed, setClosed] = useState(false);
  const ios = useSyncExternalStore(noSubscribe, isIos, () => false);

  // Count one visit per browser session.
  useEffect(() => {
    if (sessionStorage.getItem(COUNTED)) return;
    const before = Number(localStorage.getItem(VISITS) ?? 0);
    sessionStorage.setItem(COUNTED, "1");
    sessionStorage.setItem(BEFORE, String(before));
    localStorage.setItem(VISITS, String(before + 1));
  }, []);

  // Android and desktop Chrome offer their own install box; keep it for our button.
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setClosed(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!eligible || closed || pathname.startsWith("/chats/") || (!event && !ios)) return null;

  function dismiss() {
    localStorage.setItem(DISMISSED, String(Date.now()));
    setClosed(true);
  }

  async function install() {
    if (!event) return;
    await event.prompt();
    const choice = await event.userChoice;
    setEvent(null);
    if (choice.outcome === "accepted") setClosed(true);
  }

  return (
    <div role="region" aria-label="Add to home screen" className="mb-4 flex items-center gap-3 rounded-card border border-accent/40 bg-accent-soft p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static icon, no optimizing needed */}
      <img src="/icon-192.png" alt="" width={40} height={40} className="size-10 rounded-xl" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Add Join Me to your home screen</p>
        <p className="text-muted">
          {event ? "Open it like an app, in one tap." : "Tap the Share button, then “Add to Home Screen”."}
        </p>
      </div>
      {event && (
        <button type="button" onClick={install} className="min-h-11 rounded-card bg-accent px-4 text-sm font-semibold text-accent-ink">
          Add
        </button>
      )}
      <button type="button" onClick={dismiss} aria-label="Not now" className="-m-1 flex size-11 shrink-0 items-center justify-center text-muted">
        ✕
      </button>
    </div>
  );
}
