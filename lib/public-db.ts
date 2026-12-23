import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** A visitor's view of the database, with no cookies: only what anyone may read. */
export function publicDb() {
  return createClient<Database>(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
}
