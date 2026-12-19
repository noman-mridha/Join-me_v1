/** A tiny iCalendar (.ics) builder for one plan. */

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function stamp(iso: string | Date): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Lines longer than 75 bytes are folded, as the format asks. */
function fold(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (bytes.encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

export function planIcs(p: {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location: string;
  url: string;
  remind: boolean;
}): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Join Me//Plans//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${p.id}@join-me`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(p.startsAt)}`,
    `DTEND:${stamp(p.endsAt)}`,
    `SUMMARY:${esc(p.title)}`,
    `LOCATION:${esc(p.location)}`,
    `DESCRIPTION:${esc(`Plan on Join Me: ${p.url}\nMeet in a public place and tell someone where you are going.`)}`,
    `URL:${p.url}`,
    ...(p.remind
      ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(p.title)}`, "TRIGGER:-PT1H", "END:VALARM"]
      : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
