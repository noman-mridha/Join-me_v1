"use client";

import { useState, useSyncExternalStore } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { ReportForm, type Member } from "@/components/safety/ReportForm";

export type EndedMeetup = { postId: string; title: string; host: Member };

const KEY = "jm_after_meetup_done";

const EVENT = "jm-after-meetup";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function parseDone(raw: string): string[] {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** "How did it go?" for in-person plans you joined that ended in the last 2 days. */
export function AfterMeetup({ meetups }: { meetups: EndedMeetup[] }) {
  const raw = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) ?? "[]",
    () => null,
  );
  const [reporting, setReporting] = useState(false);

  if (raw === null) return null;
  const done = parseDone(raw);
  const m = meetups.find((x) => !done.includes(x.postId));
  if (!m) return null;

  function finish() {
    if (!m) return;
    // Keep the list short: only ids that could still show.
    const keep = new Set(meetups.map((x) => x.postId));
    const next = [...done.filter((id) => keep.has(id)), m.postId];
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  }

  const name = m.host.first_name ?? "the host";
  return (
    <section aria-label="How did it go?" className="rounded-card border border-line bg-surface p-4">
      <p className="font-medium">
        How did it go with {name} at “{m.title}”?
      </p>
      <p className="mt-1 text-sm text-muted">If anything felt wrong, tell us. Only our team sees it.</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={finish}
          className="min-h-11 flex-1 rounded-card bg-accent font-semibold text-accent-ink"
        >
          All good
        </button>
        <button
          type="button"
          onClick={() => setReporting(true)}
          className="min-h-11 flex-1 rounded-card border border-line font-medium"
        >
          Report a problem
        </button>
      </div>
      <Sheet open={reporting} onClose={() => setReporting(false)} title={`Report ${name}`}>
        {reporting && (
          <ReportForm
            member={m.host}
            postId={m.postId}
            onDone={() => {
              setReporting(false);
              finish();
            }}
          />
        )}
      </Sheet>
    </section>
  );
}
