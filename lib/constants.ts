export const LIMITS = {
  firstName: 30,
  bio: 160,
  title: 60,
  message: 1000,
  postsPerDay: 5,
  quietTapsPerDay: 5,
} as const;

export const TIME_ZONE = "Asia/Dhaka";

export const AREA_COOKIE = "jm_area";

/** The phone's time zone, set in the browser so pages can show local times. */
export const TZ_COOKIE = "jm_tz";

/** Suggested titles per category, nudging toward public places. */
export const TITLE_PLACEHOLDERS: Record<string, string> = {
  chess: "Chess at the tea stall",
  ludo: "Ludo at the café",
  cricket: "Cricket in the park",
  walks: "Evening walk around the lake",
  coffee: "Tea at the corner stall",
  "online-games": "A few rounds online",
  "board-games": "Board games at the café",
  "just-talking": "Chat over tea in the park",
};

export const DEFAULT_DURATION_HOURS = 2;
/** "Decide in chat" plans stay open this long while people agree on a time. */
export const FLEXIBLE_OPEN_DAYS = 7;

/** Tapping one sends it straight away. */
export const QUICK_REPLIES = [
  "Hi, I’d love to join!",
  "What time works?",
  "Where exactly?",
  "See you there!",
  "Sorry, I can’t make it",
] as const;

export const REPORT_REASONS = [
  { value: "harassment", label: "Harassment" },
  { value: "spam", label: "Spam" },
  { value: "unsafe", label: "Feels unsafe" },
  { value: "fake", label: "Fake profile" },
  { value: "other", label: "Other" },
] as const;

export const MAX_HOBBIES = 10;
export const AVATAR_SIZE = 512;

/** Change this date whenever the Terms, Privacy Policy or Community rules change. */
export const TERMS_VERSION = "2026-12-19";

/** How long an "I'm free" status lasts. */
export const FREE_FOR = [
  { value: "hour", label: "1 hour" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
] as const;
export type FreeFor = (typeof FREE_FOR)[number]["value"];
