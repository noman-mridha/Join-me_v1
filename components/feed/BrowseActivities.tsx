import Link from "next/link";

/** Every activity, each linking to its own page. For visitors on Home. */
export function BrowseActivities({ categories }: { categories: { slug: string; name: string; emoji: string | null }[] }) {
  if (categories.length === 0) return null;
  return (
    <section aria-labelledby="browse" className="rounded-card border border-line bg-surface p-4">
      <h2 id="browse" className="font-semibold">
        Browse by activity
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/a/${c.slug}`}
              className="flex min-h-11 items-center gap-1 rounded-full border border-line bg-surface px-4 text-sm"
            >
              <span aria-hidden>{c.emoji}</span>
              {c.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
