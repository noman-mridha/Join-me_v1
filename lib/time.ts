// Every time is stored in UTC and shown in the viewer's own time zone.
// Dhaka is the default for anyone whose time zone we don't know yet.
export const DEFAULT_TIME_ZONE = "Asia/Dhaka";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const formatters = new Map<string, Intl.DateTimeFormat>();

/** True if the browser and server both know this IANA time zone name. */
export function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length === 0 || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Wall-clock fields of a moment in a time zone. */
function parts(d: Date, tz: string) {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: isTimeZone(tz) ? tz : DEFAULT_TIME_ZONE,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    });
    formatters.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const year = Number(p.year);
  const month = Number(p.month) - 1;
  const day = Number(p.day);
  const hour = Number(p.hour) % 24;
  const minute = Number(p.minute);
  const wall = Date.UTC(year, month, day, hour, minute);
  return { year, month, day, hour, minute, weekday: new Date(wall).getUTCDay(), dayNumber: Math.floor(wall / DAY_MS), wall };
}

function clockOf(hour: number, minute: number) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}${minute ? `:${String(minute).padStart(2, "0")}` : ""} ${hour < 12 ? "AM" : "PM"}`;
}

/** "9:30 PM" in a time zone. */
export function clock(value: string | Date, tz = DEFAULT_TIME_ZONE): string {
  const p = parts(new Date(value), tz);
  return clockOf(p.hour, p.minute);
}

/** "Today 3:30 PM", "Tomorrow 5 PM", "Fri 26 Dec, 4 PM". Always a real day, never "tonight". */
export function friendlyTime(value: string | Date, tz = DEFAULT_TIME_ZONE, now = new Date()): string {
  const p = parts(new Date(value), tz);
  const diff = p.dayNumber - parts(now, tz).dayNumber;
  const time = clockOf(p.hour, p.minute);
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Tomorrow ${time}`;
  if (diff === -1) return `Yesterday ${time}`;
  return `${WEEKDAYS[p.weekday]} ${p.day} ${MONTHS[p.month]}, ${time}`;
}

/** "last Friday", "3 days ago" style label for history lists. */
export function friendlyDay(value: string | Date, tz = DEFAULT_TIME_ZONE, now = new Date()): string {
  const p = parts(new Date(value), tz);
  const diff = parts(now, tz).dayNumber - p.dayNumber;
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff < 7) return `last ${LONG_WEEKDAYS[p.weekday]}`;
  return `${p.day} ${MONTHS[p.month]}`;
}

/** "Sat 19 Dec, 7 PM", for a plan's own page. */
export function fullDateTime(value: string | Date, tz = DEFAULT_TIME_ZONE): string {
  const p = parts(new Date(value), tz);
  return `${WEEKDAYS[p.weekday]} ${p.day} ${MONTHS[p.month]}, ${clockOf(p.hour, p.minute)}`;
}

/** "Dhaka", "New York", "London": the readable end of a time zone name. */
export function zoneName(tz: string): string {
  return (tz.split("/").pop() ?? tz).replaceAll("_", " ");
}

/** Parse an <input type="datetime-local"> value ("2026-12-20T18:30") as wall-clock time in a time zone. */
export function parseLocal(value: string, tz = DEFAULT_TIME_ZONE): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const wall = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  if (Number.isNaN(wall)) return null;
  // Guess, then correct by the zone's offset at that moment (twice, for daylight-saving edges).
  let t = wall;
  for (let i = 0; i < 2; i++) t = wall - (parts(new Date(t), tz).wall - t);
  return new Date(t);
}

/** Current wall-clock time in a time zone, formatted for a datetime-local "min" attribute. */
export function localNow(tz = DEFAULT_TIME_ZONE, now = new Date()): string {
  return new Date(parts(now, tz).wall).toISOString().slice(0, 16);
}

/** ISO timestamp for now minus the given number of days. */
export function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

export type TimeKind = "now" | "fixed" | "flexible";

/** What a plan card says for "when": "Now", "Today 7 PM", or "Time to agree in chat". */
export function planTime(
  startsAt: string,
  timeKind: string | null | undefined,
  tz = DEFAULT_TIME_ZONE,
  now = new Date(),
): string {
  if (timeKind === "flexible") return "Time to agree in chat";
  if (timeKind === "now" && new Date(startsAt).getTime() > now.getTime() - 2 * 60 * 60 * 1000) return "Now";
  return friendlyTime(startsAt, tz, now);
}
