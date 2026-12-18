import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AREA_COOKIE } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

/** The signed-in user's client, id and profile. proxy.ts already guards pages; this is the safety net. */
export async function getMe() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, first_name, area_id, avatar_url, is_verified")
    .eq("id", userId)
    .single();
  if (!profile?.area_id) redirect("/onboarding");
  return { supabase, userId, profile, areaId: profile.area_id };
}

/** The area the feed is showing: the saved picker choice, else the user's own area. */
export async function getFeedAreaId(fallback: number): Promise<number> {
  const saved = Number((await cookies()).get(AREA_COOKIE)?.value);
  return Number.isInteger(saved) && saved > 0 ? saved : fallback;
}
