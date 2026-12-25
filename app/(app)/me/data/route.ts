import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * "Download my data": everything Join Me keeps about you, as a JSON file.
 * Only your own rows. Other people's messages, names and IDs are left out.
 */
export async function GET() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const [{ data: auth }, profile, interests, posts, joins, messages, taps, reports, blocks, notifications, requests, waitlist] =
    await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from("profiles")
        .select("first_name, bio, hobbies, prompts, languages, work, looking_for, avatar_url, is_verified, time_zone, terms_accepted_at, terms_version, onboarded_at, created_at, areas(name)")
        .eq("id", userId)
        .maybeSingle(),
      supabase.from("profile_interests").select("categories(name)").eq("profile_id", userId),
      supabase
        .from("posts")
        .select("id, title, mode, game_name, starts_at, ends_at, time_kind, max_people, needs_approval, status, meetup_happened, created_at, categories(name), areas(name)")
        .eq("host_id", userId)
        .order("created_at", { ascending: false }),
      supabase.from("post_joins").select("post_id, status, created_at").eq("user_id", userId),
      supabase
        .from("messages")
        .select("conversation_id, body, created_at")
        .eq("sender_id", userId)
        .order("created_at", { ascending: true }),
      supabase.from("quiet_taps").select("free_for, created_at, expires_at, withdrawn_at, categories(name)").eq("user_id", userId),
      supabase.from("reports").select("reason, details, status, created_at").eq("reporter_id", userId),
      supabase.from("blocks").select("created_at").eq("blocker_id", userId),
      supabase
        .from("notifications")
        .select("kind, title, body, read_at, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase.from("join_requests").select("post_id, status, created_at, answered_at").eq("user_id", userId),
      supabase.from("waitlist").select("post_id, created_at").eq("user_id", userId),
    ]);

  const file = {
    about: "Your data from Join Me. Messages are only the ones you sent. People you blocked are counted, not named.",
    exported_at: new Date().toISOString(),
    account: {
      email: auth.user?.email ?? null,
      phone: auth.user?.phone || null,
      signed_up_at: auth.user?.created_at ?? null,
    },
    profile: profile.data,
    interests: (interests.data ?? []).map((i) => i.categories?.name).filter(Boolean),
    plans_you_hosted: posts.data ?? [],
    plans_you_joined: joins.data ?? [],
    requests_to_join: requests.data ?? [],
    waiting_lists: waitlist.data ?? [],
    messages_you_sent: messages.data ?? [],
    im_free_statuses: taps.data ?? [],
    reports_you_sent: reports.data ?? [],
    people_you_blocked: (blocks.data ?? []).length,
    notifications: notifications.data ?? [],
  };

  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(file, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="join-me-data-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
