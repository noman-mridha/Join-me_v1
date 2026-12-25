import { Avatar } from "@/components/ui/Avatar";
import { SafetyMenu } from "@/components/safety/SafetyMenu";
import { LOOKING_FOR } from "@/lib/constants";
import { promptLabel, readPrompts } from "@/lib/profile";
import { friendlyDay } from "@/lib/time";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;
type Cat = { name: string; emoji: string | null; sort_order: number };

const chip = "rounded-full px-3 py-1 text-sm";

/**
 * Photo, first name, Verified tag, area, work or study, answers, what they're here for,
 * interests, languages, what you have in common, a trust line and meetup history.
 * Never email, full name, address or age.
 */
export async function ProfileView({
  supabase,
  userId,
  viewerId,
  showSafety = false,
  tz,
}: {
  /** The viewer's time zone. */
  tz: string;
  supabase: Client;
  userId: string;
  /** The person looking, to show what you have in common. Leave out on your own profile. */
  viewerId?: string;
  /** Show Report and Block (someone else's profile). */
  showSafety?: boolean;
}) {
  const others = viewerId && viewerId !== userId;
  const [{ data: profile }, { data: interests }, { data: hosted }, { data: joined }, { data: met }, { data: history }, viewer] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("first_name, bio, hobbies, avatar_url, is_verified, created_at, prompts, languages, work, looking_for, areas(name)")
        .eq("id", userId)
        .maybeSingle(),
      supabase.from("profile_interests").select("categories(name, emoji, sort_order)").eq("profile_id", userId),
      supabase.rpc("get_hosted_count", { p_user_id: userId }),
      supabase.rpc("get_joined_count", { p_user_id: userId }),
      supabase.rpc("get_met_count", { p_user_id: userId }),
      supabase.rpc("get_meetup_history", { p_user_id: userId }),
      others
        ? Promise.all([
            supabase.from("profiles").select("hobbies, languages, looking_for").eq("id", viewerId).maybeSingle(),
            supabase.from("profile_interests").select("categories(name)").eq("profile_id", viewerId),
          ])
        : null,
    ]);
  if (!profile) return null;

  const cats = (interests ?? [])
    .map((i) => i.categories)
    .filter((c): c is Cat => Boolean(c))
    .sort((a, b) => a.sort_order - b.sort_order);
  const answers = readPrompts(profile.prompts);
  const lookingFor = LOOKING_FOR.filter((l) => profile.looking_for.includes(l.value));

  // What the two of you share: activities, hobbies, languages and what you're both here for.
  let common: string[] = [];
  if (viewer) {
    const [{ data: v }, { data: vInterests }] = viewer;
    const vCats = new Set((vInterests ?? []).map((i) => i.categories?.name).filter(Boolean));
    const vHobbies = new Set(v?.hobbies ?? []);
    const vLangs = new Set(v?.languages ?? []);
    const vLooking = new Set(v?.looking_for ?? []);
    common = [
      ...cats.filter((c) => vCats.has(c.name)).map((c) => `${c.emoji ?? ""} ${c.name}`.trim()),
      ...profile.hobbies.filter((h) => vHobbies.has(h)),
      ...lookingFor.filter((l) => vLooking.has(l.value)).map((l) => `${l.emoji} ${l.label}`),
      ...profile.languages.filter((l) => vLangs.has(l)).map((l) => `Speaks ${l}`),
    ];
  }

  const since = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: tz }).format(
    new Date(profile.created_at),
  );
  const meetups = (hosted ?? 0) + (joined ?? 0);

  return (
    <div className="space-y-5">
      <section className="rounded-card border border-line bg-surface p-4">
        <div className="flex items-center gap-4">
          <Avatar url={profile.avatar_url} name={profile.first_name} size={80} />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold">
              {profile.first_name}
              {profile.is_verified && <span className="ml-2 align-middle text-sm font-medium text-accent">✓ Verified</span>}
            </h1>
            {profile.areas?.name && <p className="text-muted">{profile.areas.name}</p>}
            {profile.work && <p className="text-sm">{profile.work}</p>}
          </div>
          {showSafety && <SafetyMenu member={{ id: userId, first_name: profile.first_name }} label="Profile options" />}
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-card bg-accent-soft p-2">
            <dt className="text-xs text-muted">Meetups</dt>
            <dd className="text-lg font-semibold">{meetups}</dd>
          </div>
          <div className="rounded-card bg-accent-soft p-2">
            <dt className="text-xs text-muted">Met in person</dt>
            <dd className="text-lg font-semibold">
              {met ?? 0} <span className="sr-only">{met === 1 ? "person says they met them" : "people say they met them"}</span>
            </dd>
          </div>
          <div className="rounded-card bg-accent-soft p-2">
            <dt className="text-xs text-muted">Member since</dt>
            <dd className="text-sm font-semibold leading-7">{since}</dd>
          </div>
        </dl>
      </section>

      {others && common.length > 0 && (
        <section aria-labelledby="common" className="rounded-card bg-accent-soft p-4">
          <h2 id="common" className="font-semibold">
            You both like
          </h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {common.slice(0, 8).map((c) => (
              <li key={c} className={`${chip} bg-surface`}>
                {c}
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.bio && <p className="whitespace-pre-wrap">{profile.bio}</p>}

      {answers.length > 0 && (
        <section aria-label={`About ${profile.first_name ?? "them"}`} className="space-y-3">
          {answers.map((p) => (
            <figure key={p.q} className="rounded-card border border-line bg-surface p-4">
              <figcaption className="text-sm text-muted">{promptLabel(p.q)}</figcaption>
              <blockquote className="mt-1 whitespace-pre-wrap text-lg">{p.a}</blockquote>
            </figure>
          ))}
        </section>
      )}

      {lookingFor.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Here to find</h2>
          <ul className="flex flex-wrap gap-2">
            {lookingFor.map((l) => (
              <li key={l.value} className={`${chip} bg-accent-soft`}>
                <span aria-hidden>{l.emoji} </span>
                {l.label}
              </li>
            ))}
          </ul>
        </section>
      )}

      {(cats.length > 0 || profile.hobbies.length > 0) && (
        <section>
          <h2 className="mb-2 font-semibold">Interests</h2>
          <ul className="flex flex-wrap gap-2">
            {cats.map((c) => (
              <li key={c.name} className={`${chip} bg-accent-soft`}>
                <span aria-hidden>{c.emoji} </span>
                {c.name}
              </li>
            ))}
            {profile.hobbies.map((h) => (
              <li key={h} className={`${chip} border border-line`}>
                {h}
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.languages.length > 0 && (
        <p className="text-sm">
          <span className="font-semibold">Speaks </span>
          {profile.languages.join(", ")}
        </p>
      )}

      <section>
        <h2 className="mb-2 font-semibold">
          Meetups hosted <span className="font-normal text-muted">· {hosted ?? 0}</span>
        </h2>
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
          <p className="text-sm text-muted">No meetups hosted yet.</p>
        )}
      </section>
    </div>
  );
}
