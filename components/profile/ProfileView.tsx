import { Avatar } from "@/components/ui/Avatar";
import { SafetyMenu } from "@/components/safety/SafetyMenu";
import { friendlyDay } from "@/lib/time";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Photo, first name, Verified tag, area, bio, interests, hobbies, hosted count and history. Never email or full name. */
export async function ProfileView({
  supabase,
  userId,
  showSafety = false,
  tz,
}: {
  /** The viewer's time zone. */
  tz: string;
  supabase: Client;
  userId: string;
  /** Show Report and Block (someone else's profile). */
  showSafety?: boolean;
}) {
  const [{ data: profile }, { data: interests }, { data: hosted }, { data: history }] = await Promise.all([
    supabase
      .from("profiles")
      .select("first_name, bio, hobbies, avatar_url, is_verified, areas(name)")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("profile_interests").select("categories(name, emoji, sort_order)").eq("profile_id", userId),
    supabase.rpc("get_hosted_count", { p_user_id: userId }),
    supabase.rpc("get_meetup_history", { p_user_id: userId }),
  ]);
  if (!profile) return null;

  const cats = (interests ?? [])
    .map((i) => i.categories)
    .filter((c): c is { name: string; emoji: string | null; sort_order: number } => Boolean(c))
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">
        <Avatar url={profile.avatar_url} name={profile.first_name} size={80} />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold">
            {profile.first_name}
            {profile.is_verified && <span className="ml-2 align-middle text-sm font-medium text-accent">✓ Verified</span>}
          </h1>
          <p className="text-muted">{profile.areas?.name}</p>
          <p className="mt-1 text-sm">
            <span className="font-semibold">{hosted ?? 0}</span> {hosted === 1 ? "meetup" : "meetups"} hosted
          </p>
        </div>
        {showSafety && (
          <SafetyMenu member={{ id: userId, first_name: profile.first_name }} label="Profile options" />
        )}
      </div>

      {profile.bio && <p className="whitespace-pre-wrap">{profile.bio}</p>}

      {(cats.length > 0 || profile.hobbies.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <span key={c.name} className="rounded-full bg-accent-soft px-3 py-1 text-sm">
              <span aria-hidden>{c.emoji} </span>
              {c.name}
            </span>
          ))}
          {profile.hobbies.map((h) => (
            <span key={h} className="rounded-full border border-line px-3 py-1 text-sm">
              {h}
            </span>
          ))}
        </div>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Meetups</h2>
        {history && history.length > 0 ? (
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {history.map((h) => (
              <li key={h.post_id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span aria-hidden className="text-xl">{h.emoji}</span>
                <span>
                  {h.title} · {h.joined_count} {h.joined_count === 1 ? "person" : "people"} joined · {friendlyDay(h.starts_at, tz)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No meetups yet.</p>
        )}
      </section>
    </div>
  );
}
