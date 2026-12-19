import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AREA_COOKIE } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { viewerTimeZone } from "@/lib/tz";

/** The signed-in user's client, id and profile. proxy.ts already guards pages; this is the safety net. */
export async function getMe() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, first_name, area_id, avatar_url, is_verified, onboarded_at, time_zone")
    .eq("id", userId)
    .single();
  if (!profile?.onboarded_at) redirect("/onboarding");
  // The area is optional now: null means "anywhere".
  return { supabase, userId, profile, areaId: profile.area_id, timeZone: await viewerTimeZone(profile.time_zone) };
}

/** The area the feed sorts by: the saved picker choice ("any" = anywhere), else the user's own area, else none. */
export async function getFeedAreaId(fallback: number | null): Promise<number | null> {
  const raw = (await cookies()).get(AREA_COOKIE)?.value;
  if (raw === "any") return null;
  const saved = Number(raw);
  return Number.isInteger(saved) && saved > 0 ? saved : fallback;
}

/** Signed-in user id, or null for a visitor who is just looking around. */
export async function getViewer() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: data?.claims.sub ?? null };
}

/** Only same-site paths, so a login link can never send someone elsewhere. */
export function safeNext(value: unknown): string {
  const s = typeof value === "string" ? value : "";
  return /^\/(?!\/)[\w\-/?=&.%]*$/.test(s) && !s.startsWith("/login") ? s : "/";
}
