import { fullDateTime, zoneName } from "@/lib/time";

/** The message someone sends to family or a friend before meeting in person. First names only. */
export function tellSomeoneText({
  title,
  names,
  startsAt,
  timeKind,
  area,
  tz,
}: {
  title: string;
  names: (string | null)[];
  startsAt: string | null;
  timeKind?: string | null;
  area: string | null;
  tz: string;
}): string {
  const who = names.filter(Boolean).join(", ") || "someone from Join Me";
  const when =
    !startsAt || timeKind === "flexible"
      ? "at a time we're still agreeing on"
      : timeKind === "now"
        ? "now"
        : `on ${fullDateTime(startsAt, tz)} (${zoneName(tz)} time)`;
  const where = area ? ` in ${area}` : "";
  return `I'm meeting ${who} for "${title}" ${when}${where}. We'll meet in a public place. I'll message you when I'm back.`;
}
