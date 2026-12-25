import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

/** A banned account sees why things stop working, and how to ask for a review. */
export async function BannedNotice() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return null;
  const { data: me } = await supabase.from("profiles").select("is_banned").eq("id", userId).maybeSingle();
  if (!me?.is_banned) return null;
  return (
    <div role="alert" className="mb-4 rounded-card border border-red-300 bg-red-50 p-4 text-sm dark:border-red-800 dark:bg-red-950/40">
      <p className="font-semibold text-red-800 dark:text-red-200">Your account is paused</p>
      <p className="mt-1 text-red-800 dark:text-red-200">
        After a report, the Join Me team paused your account. You can still look around, but you can&apos;t post plans,
        join or send messages, and others don&apos;t see your plans.
      </p>
      <Link href="/me#feedback" className="mt-2 inline-flex min-h-11 items-center font-medium text-red-800 underline underline-offset-2 dark:text-red-200">
        Think this is a mistake? Ask for a review
      </Link>
    </div>
  );
}
