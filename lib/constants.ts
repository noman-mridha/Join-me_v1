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
  "deep-talk": "Long talk about life over tea",
  "eat-together": "Try the new biryani place",
  "study-together": "Study at the library café",
  "share-advice": "Advice on starting a small business",
  "new-in-town": "New here, keen to meet people",
  "practice-english": "Practise speaking English over coffee",
  "someone-to-talk-to": "Need someone to listen for a bit",
  "work-out": "Morning run in the park",
  "pray-together": "Friday prayers together",
  "explore-city": "Photo walk in Old Dhaka",
  "make-something": "Jam session, bring your guitar",
};

/** "Online games" plans can name the game. */
export const ONLINE_GAMES_SLUG = "online-games";

/** Plans where someone wants a listener get a short safety note. */
export const LISTENER_SLUG = "someone-to-talk-to";
export const LISTENER_NOTE =
  "Join Me is not a crisis service. If you or someone else is in danger, call your local emergency number (999 in Bangladesh). Use Report if anyone makes you feel unsafe.";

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

/** When someone is free, on "I'm free". People are matched only within the same choice. */
export const FREE_FOR = [
  { value: "now", label: "Now", ends: "For the next 2 hours" },
  { value: "evening", label: "This evening", ends: "Until 11 PM tonight" },
  { value: "tomorrow", label: "Tomorrow", ends: "All day tomorrow" },
  { value: "weekend", label: "This weekend", ends: "Friday and Saturday" },
] as const;
export type FreeFor = (typeof FREE_FOR)[number]["value"];

/** Older choices, still shown for statuses made before the change. */
export const OLD_FREE_FOR: Record<string, string> = { hour: "For 1 hour", today: "Until the end of today", week: "This week" };

/** Short questions people can answer on their profile. Keys match the database check in 0033. */
export const PROFILE_PROMPTS = [
  { key: "when_we_meet", label: "When we meet, you can expect me to…" },
  { key: "ask_me", label: "Ask me about…" },
  { key: "good_talk", label: "A good talk for me is…" },
  { key: "learning", label: "Right now I'm learning…" },
  { key: "happiest", label: "I'm happiest when…" },
  { key: "free_day", label: "A perfect free day for me is…" },
  { key: "home", label: "A place that feels like home to me is…" },
  { key: "friends_who", label: "I value friends who…" },
] as const;
export type PromptKey = (typeof PROFILE_PROMPTS)[number]["key"];
export const MAX_PROMPTS = 3;
export const PROMPT_ANSWER_MAX = 150;

export const PROFILE_LANGUAGES = ["Bangla", "English", "Hindi", "Urdu", "Arabic", "Chinese", "French", "Spanish"] as const;

/** What someone hopes to find here. Keys match the database check in 0033. */
export const LOOKING_FOR = [
  { value: "friends", label: "New friends", emoji: "🤝" },
  { value: "talk", label: "Good conversations", emoji: "💬" },
  { value: "study", label: "Study partners", emoji: "📚" },
  { value: "language", label: "Language practice", emoji: "🔤" },
  { value: "activity", label: "Activity partners", emoji: "🏃" },
  { value: "explore", label: "People to explore with", emoji: "🗺️" },
] as const;
export type LookingFor = (typeof LOOKING_FOR)[number]["value"];

export const WORK_MAX = 60;
