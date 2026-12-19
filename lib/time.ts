// Dhaka is UTC+6 all year (no daylight saving), so a fixed offset is exact.
const OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A Date whose UTC fields read as Dhaka wall-clock time. */
function dhaka(d: Date) {
  return new Date(d.getTime() + OFFSET_MS);
}

function dayNumber(d: Date) {
  return Math.floor(dhaka(d).getTime() / DAY_MS);
}

function clock(d: Date) {
  const t = dhaka(d);
  const h = t.getUTCHours();
  const m = t.getUTCMinutes();
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

/** "Today 3:30 PM", "Tomorrow 5 PM", "Fri 26 Dec, 4 PM" (Dhaka time). Always a real day, never "tonight". */
export function friendlyTime(value: string | Date, now = new Date()): string {
  const d = new Date(value);
  const diff = dayNumber(d) - dayNumber(now);
  const t = dhaka(d);
  let day: string;
  if (diff === 0) day = "Today";
  else if (diff === 1) day = "Tomorrow";
  else if (diff === -1) day = "Yesterday";
  else return `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}, ${clock(d)}`;
  return `${day} ${clock(d)}`;
}

/** "last Friday", "3 days ago" style label for history lists. */
export function friendlyDay(value: string | Date, now = new Date()): string {
  const d = new Date(value);
  const diff = dayNumber(now) - dayNumber(d);
  if (diff <= 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff < 7) return `last ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dhaka(d).getUTCDay()]}`;
  const t = dhaka(d);
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
}

/** Today's date in Dhaka at the given hour, as a real Date. dayOffset 1 = tomorrow. */
export function dhakaAt(hour: number, dayOffset = 0, now = new Date()): Date {
  const day = dayNumber(now) + dayOffset;
  return new Date(day * DAY_MS + hour * 60 * 60 * 1000 - OFFSET_MS);
}

/** Parse an <input type="datetime-local"> value ("2026-12-20T18:30") as Dhaka time. */
export function parseDhakaLocal(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+06:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Current Dhaka time formatted for a datetime-local "min" attribute. */
export function dhakaLocalNow(now = new Date()): string {
  return dhaka(now).toISOString().slice(0, 16);
}

/** ISO timestamp for now minus the given number of days. */
export function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

/** "Sat 19 Dec, 7 PM" (Dhaka time), for a plan's own page. */
export function fullDateTime(value: string | Date): string {
  const d = new Date(value);
  const t = dhaka(d);
  return `${WEEKDAYS[t.getUTCDay()]} ${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}, ${clock(d)}`;
}

export type TimeKind = "now" | "fixed" | "flexible";

/** What a plan card says for "when": "Now", "Today 7 PM", or "Time to agree in chat". */
export function planTime(startsAt: string, timeKind: string | null | undefined, now = new Date()): string {
  if (timeKind === "flexible") return "Time to agree in chat";
  if (timeKind === "now" && new Date(startsAt).getTime() > now.getTime() - 2 * 60 * 60 * 1000) return "Now";
  return friendlyTime(startsAt, now);
}
