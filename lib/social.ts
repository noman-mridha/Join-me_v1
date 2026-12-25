type Event = { verb: string; people_count: number; category_id: number };
type Category = { id: number; quiet_phrase: string };

const ICON: Record<string, string> = { connected: "🤝", met: "🎉" };
const VERB: Record<string, string> = { connected: "connected", met: "met up", planned: "planned" };

/**
 * Anonymous strip lines: activity and head count only, never names or areas.
 * Events of the same kind and activity become one line, so the strip doesn't repeat itself.
 */
export function socialLines(events: Event[], categories: Category[]): string[] {
  const phrase = new Map(categories.map((c) => [c.id, c.quiet_phrase]));
  const groups = new Map<string, { verb: string; what: string; times: number; people: number }>();
  for (const e of events) {
    const what = phrase.get(e.category_id);
    if (!what) continue;
    const verb = e.verb in VERB ? e.verb : "planned";
    const key = `${verb}:${e.category_id}`;
    const g = groups.get(key) ?? { verb, what, times: 0, people: 0 };
    g.times += 1;
    g.people = Math.max(g.people, e.people_count);
    groups.set(key, g);
  }
  return [...groups.values()].map((g) => {
    const icon = ICON[g.verb] ?? "✨";
    const did = VERB[g.verb];
    return g.times === 1
      ? `${icon} ${g.people} people ${did} to ${g.what} this week`
      : `${icon} People ${did} ${g.times} times this week to ${g.what}`;
  });
}
