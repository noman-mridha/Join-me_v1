import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginButton } from "@/components/auth/LoginGate";
import { JoinButton } from "@/components/feed/JoinButton";
import { CancelPlan } from "@/components/plan/CancelPlan";
import { LeavePlan } from "@/components/plan/LeavePlan";
import { WhoJoined, type Joiner, type Request } from "@/components/plan/WhoJoined";
import { cancelJoinRequest, leaveWaitlist } from "@/lib/actions/posts";
import { inCommon, lookingForLabel, promptLabel, readPrompts } from "@/lib/profile";
import { WaitlistButton } from "@/components/plan/WaitlistButton";
import { TellSomeone } from "@/components/safety/TellSomeone";
import { tellSomeoneText } from "@/lib/tell-someone";
import { ShareButton } from "@/components/plan/ShareButton";
import { SafetyMenu } from "@/components/safety/SafetyMenu";
import { LISTENER_NOTE, LISTENER_SLUG } from "@/lib/constants";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { getViewer } from "@/lib/me";
import { clock, fullDateTime, planTime, zoneName } from "@/lib/time";
import { viewerTimeZone } from "@/lib/tz";
import { PlanSkeleton } from "@/components/ui/Skeleton";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function loadPost(id: string) {
  if (!UUID.test(id)) return { viewer: null, post: null };
  const viewer = await getViewer();
  const { data } = await viewer.supabase.rpc("get_post", { p_id: id });
  return { viewer, post: data?.[0] ?? null };
}

export async function generateMetadata({ params }: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { post } = await loadPost(id);
  if (!post) return { title: "Plan not found · Join Me", robots: { index: false } };
  const where = post.mode === "online" ? (post.game_name ? `Online · ${post.game_name}` : "Online") : (post.area_name ?? "In person");
  const tz = await viewerTimeZone();
  const when =
    post.time_kind === "flexible" ? "Time to agree in chat" : `${fullDateTime(post.starts_at, tz)} (${zoneName(tz)} time)`;
  const description = `${post.category_name} · ${where} · ${when}. Tap Join, chat, and meet in a public place.`;
  return {
    title: `${post.title} · Join Me`,
    description,
    openGraph: { title: post.title, description, type: "website" },
    robots: post.is_over ? { index: false } : undefined,
  };
}

async function Plan({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { viewer, post } = await loadPost(id);
  if (!post || !viewer) {
    return (
      <>
        <EmptyState emoji="🧭" title="This plan isn't available" text="It may have been removed." />
        <Link href="/" className="mt-4 block text-center text-muted underline">
          See other plans
        </Link>
      </>
    );
  }

  const me = viewer.userId;
  const mine = Boolean(me) && post.host_id === me;

  // Members see the host's own time too when they live in another time zone.
  const ids = [me, post.host_id].filter((x): x is string => Boolean(x));
  const { data: zones } = ids.length
    ? await viewer.supabase.from("profiles").select("id, time_zone").in("id", ids)
    : { data: [] };
  const zoneOf = new Map((zones ?? []).map((z) => [z.id, z.time_zone]));
  const tz = await viewerTimeZone(me ? zoneOf.get(me) : null);
  const hostTz = post.host_id ? zoneOf.get(post.host_id) : null;
  const showHostTime = !mine && post.time_kind !== "flexible" && hostTz && hostTz !== tz && clock(post.starts_at, hostTz) !== clock(post.starts_at, tz);
  // Plans where the host approves each person first.
  const { data: approval } = await viewer.supabase.rpc("post_needs_approval", { p_id: post.id });
  const needsApproval = approval ?? false;
  let myRequest: string | null = null;
  let removed = false;
  if (me && !mine && !post.i_joined) {
    const { data: myJoin } = await viewer.supabase
      .from("post_joins")
      .select("removed_at")
      .eq("post_id", post.id)
      .eq("user_id", me)
      .maybeSingle();
    removed = Boolean(myJoin?.removed_at);
  }
  if (me && !mine && !post.i_joined) {
    const { data } = await viewer.supabase
      .from("join_requests")
      .select("status")
      .eq("post_id", post.id)
      .eq("user_id", me)
      .maybeSingle();
    myRequest = data?.status ?? null;
  }
  // The host sees everyone who joined, with their chats.
  let joiners: Joiner[] = [];
  let requests: Request[] = [];
  let metIds: string[] = [];
  let againIds: string[] = [];
  // A tip before joining, for someone whose profile has no photo and no answers yet.
  let thinProfile = false;
  // A little about the host, so people can decide before they join.
  let aboutHost: { answer: { question: string; text: string } | null; met: number; common: string[] } | null = null;
  if (me && !mine && !post.is_over) {
    const catLabel = (c: { name: string; emoji: string | null } | null) => (c ? `${c.emoji ?? ""} ${c.name}`.trim() : "");
    const [{ data: self }, { data: selfInterests }, { data: host }, { data: hostInterests }, { data: met }] =
      await Promise.all([
        viewer.supabase
          .from("profiles")
          .select("avatar_url, prompts, hobbies, languages, looking_for")
          .eq("id", me)
          .maybeSingle(),
        viewer.supabase.from("profile_interests").select("categories(name, emoji)").eq("profile_id", me),
        post.host_id
          ? viewer.supabase
              .from("profiles")
              .select("prompts, hobbies, languages, looking_for")
              .eq("id", post.host_id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        post.host_id
          ? viewer.supabase.from("profile_interests").select("categories(name, emoji)").eq("profile_id", post.host_id)
          : Promise.resolve({ data: [] }),
        post.host_id ? viewer.supabase.rpc("get_met_count", { p_user_id: post.host_id }) : Promise.resolve({ data: 0 }),
      ]);
    thinProfile = Boolean(self) && !self?.avatar_url && readPrompts(self?.prompts).length === 0;
    if (host) {
      const first = readPrompts(host.prompts)[0];
      aboutHost = {
        answer: first ? { question: promptLabel(first.q), text: first.a } : null,
        met: met ?? 0,
        common: inCommon(
          {
            interests: (hostInterests ?? []).map((i) => catLabel(i.categories)).filter(Boolean),
            hobbies: host.hobbies,
            languages: host.languages,
            lookingFor: host.looking_for,
          },
          {
            interests: (selfInterests ?? []).map((i) => catLabel(i.categories)).filter(Boolean),
            hobbies: self?.hobbies ?? [],
            languages: self?.languages ?? [],
            lookingFor: self?.looking_for ?? [],
          },
          lookingForLabel,
        ),
      };
    }
  }
  if (mine && post.is_over) {
    const { data: met } = await viewer.supabase
      .from("meetup_confirmations")
      .select("to_user")
      .eq("post_id", post.id)
      .eq("from_user", viewer.userId ?? "");
    metIds = (met ?? []).map((m) => m.to_user);
    const { data: again } = await viewer.supabase
      .from("meet_again")
      .select("to_user")
      .eq("post_id", post.id)
      .eq("from_user", viewer.userId ?? "");
    againIds = (again ?? []).map((m) => m.to_user);
  }
  if (mine) {
    const [{ data: joins }, { data: convs }] = await Promise.all([
      viewer.supabase
        .from("post_joins")
        .select("user_id, status, created_at, removed_at")
        .eq("post_id", post.id)
        .order("created_at", { ascending: true }),
      viewer.supabase.from("conversations").select("id, join_user_id").eq("post_id", post.id),
    ]);
    const userIds = (joins ?? []).map((j) => j.user_id).filter((x): x is string => Boolean(x));
    const { data: people } = userIds.length
      ? await viewer.supabase.from("profiles").select("id, first_name, avatar_url").in("id", userIds)
      : { data: [] };
    const person = new Map((people ?? []).map((x) => [x.id, x]));
    const chatOf = new Map((convs ?? []).map((x) => [x.join_user_id, x.id]));
    if (needsApproval) {
      const { data: reqs } = await viewer.supabase
        .from("join_requests")
        .select("user_id, created_at")
        .eq("post_id", post.id)
        .eq("status", "pending")
        .order("created_at", { ascending: true });
      const reqIds = (reqs ?? []).map((r) => r.user_id);
      // Enough about each person for the host to decide here: an answer, work or study, and what you share.
      const [{ data: asked }, { data: theirInterests }, { data: host }, { data: hostInterests }] = reqIds.length
        ? await Promise.all([
            viewer.supabase
              .from("profiles")
              .select("id, first_name, avatar_url, is_verified, work, prompts, hobbies, languages, looking_for")
              .in("id", reqIds),
            viewer.supabase.from("profile_interests").select("profile_id, categories(name, emoji)").in("profile_id", reqIds),
            viewer.supabase.from("profiles").select("hobbies, languages, looking_for").eq("id", viewer.userId ?? "").maybeSingle(),
            viewer.supabase.from("profile_interests").select("categories(name, emoji)").eq("profile_id", viewer.userId ?? ""),
          ])
        : [{ data: [] }, { data: [] }, { data: null }, { data: [] }];
      const catLabel = (c: { name: string; emoji: string | null } | null) => (c ? `${c.emoji ?? ""} ${c.name}`.trim() : "");
      const hostLikes = {
        interests: (hostInterests ?? []).map((i) => catLabel(i.categories)).filter(Boolean),
        hobbies: host?.hobbies ?? [],
        languages: host?.languages ?? [],
        lookingFor: host?.looking_for ?? [],
      };
      const order = new Map(reqIds.map((id, i) => [id, i]));
      requests = (asked ?? [])
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
        .map((x) => {
          const first = readPrompts(x.prompts)[0];
          return {
            userId: x.id,
            firstName: x.first_name,
            avatarUrl: x.avatar_url,
            verified: x.is_verified,
            work: x.work,
            answer: first ? { question: promptLabel(first.q), text: first.a } : null,
            common: inCommon(
              {
                interests: (theirInterests ?? [])
                  .filter((i) => i.profile_id === x.id)
                  .map((i) => catLabel(i.categories))
                  .filter(Boolean),
                hobbies: x.hobbies,
                languages: x.languages,
                lookingFor: x.looking_for,
              },
              hostLikes,
              lookingForLabel,
            ),
          };
        });
    }
    joiners = userIds
      .map((id, i) => ({
        userId: id,
        firstName: person.get(id)?.first_name ?? null,
        avatarUrl: person.get(id)?.avatar_url ?? null,
        left: joins?.[i]?.status === "left",
        removed: Boolean(joins?.[i]?.removed_at),
        chatId: chatOf.get(id) ?? null,
      }))
      // People still in come first; blocked people (no profile to read) are left out.
      .filter((j) => person.has(j.userId))
      .sort((x, y) => Number(x.left) - Number(y.left));
  }
  let chatId: string | undefined;
  if (me && post.i_joined && !mine) {
    const { data } = await viewer.supabase
      .from("conversations")
      .select("id")
      .eq("post_id", post.id)
      .eq("join_user_id", me)
      .maybeSingle();
    chatId = data?.id;
  }
  // max_people counts the host too.
  const left = post.max_people ? Math.max(post.max_people - 1 - post.joined_count, 0) : null;
  const spots =
    left === null
      ? `${post.joined_count} joined`
      : `${post.joined_count} joined · ${left === 0 ? "no spots left" : `${left} ${left === 1 ? "spot" : "spots"} left`}`;
  const full = left === 0;
  // A full plan has a waiting list: you see your own place, the host sees how many wait.
  let onWaitlist = false;
  let waiting = 0;
  if (me && !mine && full && !post.i_joined) {
    const { data } = await viewer.supabase
      .from("waitlist")
      .select("user_id")
      .eq("post_id", post.id)
      .eq("user_id", me)
      .maybeSingle();
    onWaitlist = Boolean(data);
  }
  if (mine) {
    const { count } = await viewer.supabase
      .from("waitlist")
      .select("user_id", { count: "exact", head: true })
      .eq("post_id", post.id);
    waiting = count ?? 0;
  }

  return (
    <article className="space-y-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="text-5xl leading-none">
          {post.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">
            <Link href={`/a/${post.category_slug}`} className="underline underline-offset-2">
              {post.category_name}
            </Link>
          </p>
          <h1 className="text-2xl font-semibold leading-snug">{post.title}</h1>
        </div>
        {me && !mine && post.host_id && (
          <SafetyMenu
            member={{ id: post.host_id, first_name: post.host_first_name }}
            postId={post.id}
            label="Plan options"
          />
        )}
      </div>

      <dl className="divide-y divide-line rounded-card border border-line bg-surface">
        <div className="flex gap-3 px-4 py-3">
          <dt className="w-16 shrink-0 text-muted">When</dt>
          <dd>
            <span className="font-medium">{planTime(post.starts_at, post.time_kind, tz)}</span>
            {post.time_kind === "flexible" ? (
              <span className="block text-sm text-muted">Open until {fullDateTime(post.ends_at, tz)}</span>
            ) : (
              <span className="block text-sm text-muted">
                {planTime(post.starts_at, post.time_kind, tz) === fullDateTime(post.starts_at, tz)
                  ? `Your time (${zoneName(tz)})`
                  : `${fullDateTime(post.starts_at, tz)}, your time (${zoneName(tz)})`}
              </span>
            )}
            {showHostTime && hostTz && (
              <span className="block text-sm text-muted">
                {fullDateTime(post.starts_at, hostTz)} for {post.host_first_name ?? "the host"} ({zoneName(hostTz)})
              </span>
            )}
          </dd>
        </div>
        <div className="flex gap-3 px-4 py-3">
          <dt className="w-16 shrink-0 text-muted">Where</dt>
          <dd>{post.mode === "online" ? (post.game_name ? `Online · ${post.game_name}` : "Online") : (post.area_name ?? "In person, place to agree in chat")}</dd>
        </div>
        <div className="flex gap-3 px-4 py-3">
          <dt className="w-16 shrink-0 text-muted">People</dt>
          <dd>
            {spots}
            {needsApproval && <span className="block text-sm text-muted">The host approves each person</span>}
          </dd>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <dt className="w-16 shrink-0 text-muted">Host</dt>
          <dd>
            {mine ? (
              "You"
            ) : me && post.host_id ? (
              <Link href={`/u/${post.host_id}`} className="flex items-center gap-2 underline-offset-2 hover:underline">
                <Avatar url={post.host_avatar_url} name={post.host_first_name} size={32} />
                {post.host_first_name}
                {post.host_is_verified && <span className="text-sm text-accent">✓ Verified</span>}
              </Link>
            ) : (
              <span className="text-muted">Log in to see who is hosting</span>
            )}
          </dd>
        </div>
      </dl>

      {aboutHost && post.host_id && (
        <section aria-labelledby="about-host" className="space-y-2 rounded-card border border-line bg-surface p-4">
          <h2 id="about-host" className="font-semibold">
            About {post.host_first_name ?? "the host"}
          </h2>
          {aboutHost.answer && (
            <figure className="rounded-card bg-accent-soft px-3 py-2">
              <figcaption className="text-xs text-muted">{aboutHost.answer.question}</figcaption>
              <blockquote>{aboutHost.answer.text}</blockquote>
            </figure>
          )}
          <p className="text-sm">
            {aboutHost.met > 0
              ? `${aboutHost.met} ${aboutHost.met === 1 ? "person has" : "people have"} met ${post.host_first_name ?? "them"} through Join Me`
              : `${post.host_first_name ?? "This host"} is new to meeting people here`}
          </p>
          {aboutHost.common.length > 0 && (
            <p className="text-sm">
              <span className="font-medium">You both like: </span>
              {aboutHost.common.slice(0, 4).join(", ")}
            </p>
          )}
          <Link
            href={`/u/${post.host_id}`}
            className="inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-2"
          >
            {post.host_first_name ? `See ${post.host_first_name}'s full profile` : "See their full profile"}
          </Link>
        </section>
      )}

      {post.is_over ? (
        <p className="rounded-card bg-bg p-4 text-center text-muted">This plan is no longer open.</p>
      ) : !me && full ? (
        <div className="space-y-2 rounded-card bg-bg p-4 text-center">
          <p className="font-medium">This plan is full.</p>
          <p className="text-sm text-muted">Log in to join the waiting list. If someone leaves, the first person waiting gets the spot.</p>
          <LoginButton
            label="Join the waiting list"
            reason="Log in to join the waiting list"
            next={`/p/${post.id}`}
            className="min-h-12 w-full rounded-card bg-accent px-4 font-semibold text-accent-ink shadow-sm"
          />
        </div>
      ) : !me ? (
        <LoginButton
          label={needsApproval ? "Ask to join" : "Join"}
          reason={needsApproval ? "Log in to ask the host" : "Log in to join this plan"}
          joinPostId={post.id}
          className="min-h-12 w-full rounded-card bg-accent px-4 font-semibold text-accent-ink shadow-sm"
        />
      ) : mine ? (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/p/${post.id}/edit`} className="flex min-h-12 items-center justify-center rounded-card border border-line font-medium">
              Edit plan
            </Link>
            <Link href="/chats" className="flex min-h-12 items-center justify-center rounded-card border border-line font-medium">
              See chats
            </Link>
          </div>
          <CancelPlan postId={post.id} joined={post.joined_count} />
        </div>
      ) : post.i_joined && chatId ? (
        <div className="space-y-1">
          <Link
            href={`/chats/${chatId}`}
            className="flex min-h-12 items-center justify-center rounded-card border border-accent font-semibold text-accent"
          >
            Open chat
          </Link>
          <LeavePlan postId={post.id} back={`/p/${post.id}`} />
        </div>
      ) : removed ? (
        <p className="rounded-card bg-bg p-4 text-center text-muted">The host removed you from this plan.</p>
      ) : myRequest !== "pending" && myRequest !== "declined" && full ? (
        onWaitlist ? (
          <div className="space-y-1 rounded-card bg-accent-soft p-4 text-center">
            <p className="font-medium">You&apos;re on the waiting list</p>
            <p className="text-sm">If a spot opens, you&apos;ll get a notice.</p>
            <form action={leaveWaitlist}>
              <input type="hidden" name="postId" value={post.id} />
              <button className="min-h-11 px-3 text-sm text-muted underline underline-offset-2">Leave the waiting list</button>
            </form>
          </div>
        ) : (
          <WaitlistButton postId={post.id} />
        )
      ) : (
        myRequest === "pending" ? (
          <div className="space-y-1 rounded-card bg-accent-soft p-4 text-center">
            <p className="font-medium">Request sent</p>
            <p className="text-sm">You&apos;ll get a notice when the host answers.</p>
            <form action={cancelJoinRequest}>
              <input type="hidden" name="postId" value={post.id} />
              <button className="min-h-11 px-3 text-sm text-muted underline underline-offset-2">Cancel request</button>
            </form>
          </div>
        ) : myRequest === "declined" ? (
          <p className="rounded-card bg-bg p-4 text-center text-muted">The host can&apos;t take you on this plan.</p>
        ) : (
          <div className="space-y-2">
            {thinProfile && (
              <p role="note" className="rounded-card bg-accent-soft p-3 text-sm">
                Hosts are more likely to say yes when they can see who you are.{" "}
                <Link href="/me" className="font-medium text-accent underline underline-offset-2">
                  Add a photo or a short answer
                </Link>
                .
              </p>
            )}
            <JoinButton postId={post.id} label={needsApproval ? "Ask to join" : "Join"} />
          </div>
        )
      )}

      {mine && waiting > 0 && !post.is_over && (
        <p className="rounded-card bg-accent-soft p-4 text-sm">
          {waiting === 1 ? "1 person is" : `${waiting} people are`} on the waiting list. If someone leaves, the first one gets the spot.
        </p>
      )}

      {mine && (
        <WhoJoined
          joiners={joiners}
          requests={requests}
          postId={post.id}
          canRemove={!post.is_over}
          canConfirm={post.is_over}
          metIds={metIds}
          againIds={againIds}
        />
      )}

      {!post.is_over && <ShareButton title={post.title} path={`/p/${post.id}`} />}

      {!post.is_over && post.time_kind !== "flexible" && (mine || post.i_joined) && (
        <a
          href={`/p/${post.id}/calendar`}
          download="join-me-plan.ics"
          className="flex min-h-12 items-center justify-center gap-2 rounded-card border border-line font-medium"
        >
          <span aria-hidden>📅</span> Add to calendar
        </a>
      )}

      {!post.is_over && post.mode === "offline" && (mine || (post.i_joined && chatId)) && (
        <TellSomeone
          text={tellSomeoneText({
            title: post.title,
            names: mine ? [] : [post.host_first_name],
            startsAt: post.starts_at,
            timeKind: post.time_kind,
            area: post.area_name,
            tz,
          })}
          path={`/p/${post.id}`}
        />
      )}

      {post.category_slug === LISTENER_SLUG && (
        <p role="note" className="rounded-card bg-accent-soft p-4 text-sm">
          {LISTENER_NOTE}
        </p>
      )}
      <p className="text-center text-sm text-muted">Always meet in a public place, and tell someone where you are going.</p>
    </article>
  );
}

export default function PlanPage({ params }: PageProps<"/p/[id]">) {
  return (
    <Suspense fallback={<PlanSkeleton />}>
      <Plan params={params} />
    </Suspense>
  );
}
