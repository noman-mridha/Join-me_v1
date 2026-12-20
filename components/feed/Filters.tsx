"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setFeedArea } from "@/lib/actions/posts";
import { Sheet } from "@/components/ui/Sheet";
import { Icon } from "@/components/ui/Icon";

type Category = { slug: string; name: string; emoji: string | null };
type Mode = "online" | "offline" | undefined;
type Area = { id: number; name: string };

function href(c: string | undefined, m: Mode) {
  const q = new URLSearchParams();
  if (c) q.set("c", c);
  if (m) q.set("m", m);
  const s = q.toString();
  return s ? `/?${s}` : "/";
}

const MODES = [
  [undefined, "Both"],
  ["offline", "In person"],
  ["online", "Online"],
] as const;

const plans = (n: number) => (n === 1 ? "1 plan" : `${n} plans`);

const chip = (on: boolean) =>
  `flex min-h-11 items-center gap-1 rounded-full border px-4 text-sm ${
    on ? "border-accent bg-accent-soft font-semibold" : "border-line bg-surface"
  }`;

/** One Filters button for area, activity and In person / Online, with how many plans match. */
export function Filters({
  categories,
  areas,
  c,
  m,
  areaId,
  shown,
  all,
}: {
  categories: Category[];
  areas: Area[];
  c?: string;
  m: Mode;
  areaId: number | null;
  /** Plans on the page now. */
  shown: number;
  /** Every plan in the current area, to count matches while you choose. */
  all: { slug: string; mode: "online" | "offline" }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [cat, setCat] = useState(c);
  const [mode, setMode] = useState<Mode>(m);
  const [area, setArea] = useState<number | null>(areaId);

  const category = categories.find((x) => x.slug === c);
  const areaName = areas.find((a) => a.id === areaId)?.name;
  const active = (c ? 1 : 0) + (m ? 1 : 0) + (areaId ? 1 : 0);
  const sameArea = area === areaId;
  const matches = all.filter((p) => (!cat || p.slug === cat) && (!mode || p.mode === mode)).length;

  function openSheet() {
    setCat(c);
    setMode(m);
    setArea(areaId);
    setOpen(true);
  }

  function apply() {
    startTransition(async () => {
      if (!sameArea) {
        const fd = new FormData();
        fd.set("areaId", area ? String(area) : "");
        await setFeedArea(fd);
      }
      setOpen(false);
      router.push(href(cat, mode));
      router.refresh();
    });
  }

  function clearArea() {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("areaId", "");
      await setFeedArea(fd);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={openSheet}
          aria-haspopup="dialog"
          className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium"
        >
          <Icon name="filters" size={18} />
          Filters
          {active > 0 && (
            <span className="flex size-6 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink">
              {active}
            </span>
          )}
        </button>
        <p className="text-sm text-muted" aria-live="polite">
          {plans(shown)}
        </p>
      </div>

      {active > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Filters in use">
          {areaName && (
            <li>
              <button type="button" onClick={clearArea} disabled={pending} className={chip(true)} aria-label={`Remove area ${areaName}`}>
                📍 {areaName} <span aria-hidden>✕</span>
              </button>
            </li>
          )}
          {category && (
            <li>
              <Link href={href(undefined, m)} className={chip(true)} aria-label={`Remove ${category.name}`}>
                <span aria-hidden>{category.emoji}</span> {category.name} <span aria-hidden>✕</span>
              </Link>
            </li>
          )}
          {m && (
            <li>
              <Link href={href(c, undefined)} className={chip(true)} aria-label={`Remove ${m === "online" ? "Online" : "In person"}`}>
                {m === "online" ? "Online" : "In person"} <span aria-hidden>✕</span>
              </Link>
            </li>
          )}
        </ul>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Filters">
        <div className="max-h-[70dvh] space-y-5 overflow-y-auto">
          <div className="space-y-2">
            <label htmlFor="filter-area" className="block text-sm font-medium">
              Area
            </label>
            <select
              id="filter-area"
              value={area ?? ""}
              onChange={(e) => setArea(e.target.value ? Number(e.target.value) : null)}
              className="min-h-12 w-full rounded-card border border-line bg-surface px-3 text-base"
            >
              <option value="">Anywhere</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">How</legend>
            <div className="grid grid-cols-3 rounded-full border border-line bg-surface p-1 text-sm">
              {MODES.map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={`min-h-10 rounded-full ${mode === value ? "bg-accent font-semibold text-accent-ink" : "text-muted"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">Activity</legend>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-pressed={!cat} onClick={() => setCat(undefined)} className={chip(!cat)}>
                All
              </button>
              {categories.map((x) => (
                <button key={x.slug} type="button" aria-pressed={cat === x.slug} onClick={() => setCat(x.slug)} className={chip(cat === x.slug)}>
                  <span aria-hidden>{x.emoji}</span>
                  {x.name}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <button
            type="button"
            onClick={() => {
              setCat(undefined);
              setMode(undefined);
              setArea(null);
            }}
            className="min-h-12 rounded-card border border-line px-4 font-medium"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={pending}
            className="min-h-12 rounded-card bg-accent px-4 font-semibold text-accent-ink disabled:opacity-60"
          >
            {pending ? "Loading…" : sameArea ? `Show ${plans(matches)}` : "Show plans"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
