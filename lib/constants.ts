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
