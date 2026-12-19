type Event = { verb: string; people_count: number; category_id: number };
type Category = { id: number; quiet_phrase: string };

/** Anonymous strip lines: activity and head count only, never names or areas. */
export function socialLines(events: Event[], categories: Category[]): string[] {
  const phrase = new Map(categories.map((c) => [c.id, c.quiet_phrase]));
  return events.flatMap((e) => {
    const what = phrase.get(e.category_id);
    if (!what) return [];
    if (e.verb === "connected") return [`🤝 ${e.people_count} people connected to ${what}`];
    if (e.verb === "met") return [`🎉 ${e.people_count} people met up to ${what}`];
    return [`✨ ${e.people_count} people planned to ${what}`];
  });
}
