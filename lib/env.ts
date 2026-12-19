function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env.local and fill it in.`);
  return value;
}

// Only the public URL and publishable key. The secret key is never used in this app.
export const SUPABASE_URL = required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_KEY = required(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

/** Phone sign-in needs an SMS provider in Supabase. Set NEXT_PUBLIC_PHONE_LOGIN=on once it is set up. */
export const PHONE_LOGIN = process.env.NEXT_PUBLIC_PHONE_LOGIN === "on";

/** Shown on the Privacy and Terms pages. Leave empty until there is an inbox for it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
