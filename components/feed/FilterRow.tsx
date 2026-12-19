import Link from "next/link";

type Category = { slug: string; name: string; emoji: string | null };
type Mode = "online" | "offline" | undefined;

function href(c: string | undefined, m: Mode) {
  const q = new URLSearchParams();
  if (c) q.set("c", c);
  if (m) q.set("m", m);
  const s = q.toString();
  return s ? `/?${s}` : "/";
}

const chip = (on: boolean) =>
  `flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-4 text-sm ${
    on ? "border-accent bg-accent-soft font-semibold" : "border-line bg-surface"
  }`;

/** Category chips and the Online / Offline / Both switch. Filters live in the URL. */
export function FilterRow({ categories, c, m }: { categories: Category[]; c?: string; m: Mode }) {
  return (
    <div className="space-y-3">
      <div className="relative -mx-4">
      <div className="flex gap-2 overflow-x-auto px-4 pb-1 pr-12 [scrollbar-width:none]">
        <Link href={href(undefined, m)} className={chip(!c)}>
          All
        </Link>
        {categories.map((cat) => (
          <Link key={cat.slug} href={href(cat.slug, m)} className={chip(c === cat.slug)}>
            <span aria-hidden>{cat.emoji}</span>
            {cat.name}
          </Link>
        ))}
      </div>
        {/* Shows there is more to scroll to. */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-bg to-transparent" />
      </div>
      <div className="grid grid-cols-3 rounded-full border border-line bg-surface p-1 text-sm">
        {(
          [
            [undefined, "Both"],
            ["offline", "In person"],
            ["online", "Online"],
          ] as const
        ).map(([value, label]) => (
          <Link
            key={label}
            href={href(c, value)}
            className={`flex min-h-10 items-center justify-center rounded-full ${
              m === value ? "bg-accent font-semibold text-accent-ink" : "text-muted"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
