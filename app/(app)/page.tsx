import Link from "next/link";
import { Suspense } from "react";
import { LoginButton } from "@/components/auth/LoginGate";
import { Filters } from "@/components/feed/Filters";
import { HostPrompt } from "@/components/feed/HostPrompt";
import { HowItWorks, SafetyPromises } from "@/components/feed/HowItWorks";
import { BrowseActivities } from "@/components/feed/BrowseActivities";
import { PostCard } from "@/components/feed/PostCard";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { SocialProofStrip } from "@/components/feed/SocialProofStrip";
import { AfterMeetup, type EndedMeetup } from "@/components/safety/AfterMeetup";
import { getFeedAreaId, getMe, getViewer } from "@/lib/me";
import { viewerTimeZone } from "@/lib/tz";
import { socialLines } from "@/lib/social";
import { isoDaysAgo } from "@/lib/time";
import { FeedSkeleton } from "@/components/ui/Skeleton";

type Search = { c?: string; m?: string };

/** "No chess plans yet. Be the first to start one." */
function emptyText(category?: string) {
  return category
    ? `No “${category}” plans yet. Be the first to start one.`
    : "No plans yet. Be the first to start one.";
}

function startLabel(category?: string) {
  return category ? `Start a “${category}” plan` : "Start a plan";
}

async function Feed({ searchParams }: { searchParams: Promise<Search> }) {
  const { c, m } = await searchParams;
  const mode = m === "online" || m === "offline" ? m : undefined;
  const viewer = await getViewer();
  if (!viewer.userId) return <GuestFeed c={c} mode={mode} />;
  const { supabase, userId, areaId: myArea, timeZone } = await getMe();
  const areaId = await getFeedAreaId(myArea);
  const weekAgo = isoDaysAgo(7);

  const [{ data: areas }, { data: categories }, { data: events }, { data: prompt }, { data: myJoins }] = await Promise.all([
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
    supabase.from("categories").select("id, slug, name, emoji, quiet_phrase").eq("is_system", true).order("sort_order"),
    supabase
      .from("activity_events")
      .select("verb, people_count, category_id, area_id")
      .gte("happened_at", weekAgo)
      .order("happened_at", { ascending: false })
      .limit(12),
    supabase
      .from("posts")
      .select("id, category_id")
      .eq("host_id", userId)
      .eq("status", "active")
      .is("meetup_happened", null)
      .neq("time_kind", "flexible")
      .lte("starts_at", isoDaysAgo(0))
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("post_joins").select("post_id").eq("user_id", userId).neq("status", "left"),
  ]);

  // In-person plans I joined that ended in the last 2 days
  const joinedPostIds = (myJoins ?? []).map((j) => j.post_id).filter((id): id is string => !!id);
  const { data: ended } = joinedPostIds.length
    ? await supabase
        .from("posts")
        .select("id, title, meetup_happened, host:profiles!posts_host_id_fkey(id, first_name)")
        .in("id", joinedPostIds)
        .eq("mode", "offline")
        .eq("status", "active")
        .neq("time_kind", "flexible")
        .lte("ends_at", isoDaysAgo(0))
        .gte("ends_at", isoDaysAgo(2))
        .order("ends_at", { ascending: false })
        .limit(5)
    : { data: [] };
  const endedMeetups: EndedMeetup[] = (ended ?? []).flatMap((p) =>
    p.host && p.meetup_happened !== false ? [{ postId: p.id, title: p.title, host: p.host }] : [],
  );

  const category = categories?.find((x) => x.slug === c);
  const filtered = Boolean(category || mode);
  const [{ data: posts }, { data: everything }] = await Promise.all([
    supabase.rpc("get_feed", { p_area_id: areaId, p_category_id: category?.id, p_mode: mode }),
    // Every plan in this area, so the Filters panel can count matches while you choose.
    filtered ? supabase.rpc("get_feed", { p_area_id: areaId }) : Promise.resolve({ data: null }),
  ]);
  const all = (everything ?? posts ?? []).map((p) => ({ slug: p.category_slug, mode: p.mode }));

  // Chat links for plans I've joined
  const joinedIds = (posts ?? []).filter((p) => p.i_joined).map((p) => p.id);
  const { data: chats } = joinedIds.length
    ? await supabase.from("conversations").select("id, post_id").eq("join_user_id", userId).in("post_id", joinedIds)
    : { data: [] };
  const chatFor = new Map((chats ?? []).map((x) => [x.post_id, x.id]));
  // Which plans need the host's approval, and which are full, so each card shows the right button.
  const openIds = (posts ?? []).filter((p) => !p.i_joined && p.host_id !== userId).map((p) => p.id);
  const { data: rules } = openIds.length
    ? await supabase.from("posts").select("id, needs_approval, max_people").in("id", openIds)
    : { data: [] };
  const ruleFor = new Map((rules ?? []).map((r) => [r.id, r]));
  const cards = (posts ?? []).map((p) => {
    const r = ruleFor.get(p.id);
    return { ...p, needs_approval: r?.needs_approval ?? false, is_full: r?.max_people ? p.joined_count + 1 >= r.max_people : false };
  });

  const catName = new Map((categories ?? []).map((x) => [x.id, x]));
  const lines = socialLines(events ?? [], categories ?? []);
  const promptCat = prompt ? catName.get(prompt.category_id) : undefined;

  return (
    <div className="space-y-4">
      <SocialProofStrip lines={lines} />
      <AfterMeetup meetups={endedMeetups} />
      {prompt && <HostPrompt postId={prompt.id} activity={promptCat?.name.toLowerCase() ?? "your plan"} />}
      <Filters
        categories={categories ?? []}
        areas={areas ?? []}
        c={category?.slug}
        m={mode}
        areaId={areaId}
        shown={posts?.length ?? 0}
        all={all}
      />
      {posts && posts.length > 0 ? (
        cards.map((p) => <PostCard key={p.id} post={p} me={userId} chatId={chatFor.get(p.id)} tz={timeZone} />)
      ) : (
        <div className="rounded-card border border-line bg-surface p-6 text-center">
          <p className="font-medium">{emptyText(category?.name)}</p>
          <div className="mt-4 flex gap-2">
            <Link
              href={category ? `/new?c=${category.slug}` : "/new"}
              className="flex min-h-11 flex-1 items-center justify-center rounded-card bg-accent px-2 font-semibold text-accent-ink"
            >
              {startLabel(category?.name)}
            </Link>
            <Link href="/quiet" className="flex min-h-11 flex-1 items-center justify-center rounded-card border border-line font-medium">
              I&apos;m free
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

/** What a visitor sees: activities only, never who posted them. */
async function GuestFeed({ c, mode }: { c?: string; mode?: "online" | "offline" }) {
  const { supabase } = await getViewer();
  const areaId = await getFeedAreaId(null);
  const tz = await viewerTimeZone();
  const [{ data: areas }, { data: categories }, { data: events }] = await Promise.all([
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
    supabase.from("categories").select("id, slug, name, emoji, quiet_phrase").eq("is_system", true).order("sort_order"),
    supabase
      .from("activity_events")
      .select("verb, people_count, category_id, area_id")
      .gte("happened_at", isoDaysAgo(7))
      .order("happened_at", { ascending: false })
      .limit(12),
  ]);
  const category = categories?.find((x) => x.slug === c);
  const filtered = Boolean(category || mode);
  const [{ data: posts }, { data: everything }] = await Promise.all([
    supabase.rpc("get_public_feed", { p_area_id: areaId ?? undefined, p_category_id: category?.id, p_mode: mode }),
    filtered ? supabase.rpc("get_public_feed", { p_area_id: areaId ?? undefined }) : Promise.resolve({ data: null }),
  ]);
  const all = (everything ?? posts ?? []).map((p) => ({ slug: p.category_slug, mode: p.mode }));
  const lines = socialLines(events ?? [], categories ?? []);

  return (
    <div className="space-y-4">
      <HowItWorks />
      <SocialProofStrip lines={lines} />
      <Filters
        categories={categories ?? []}
        areas={areas ?? []}
        c={category?.slug}
        m={mode}
        areaId={areaId}
        shown={posts?.length ?? 0}
        all={all}
      />
      {posts && posts.length > 0 ? (
        posts.map((p) => <PostCard key={p.id} post={p} guest tz={tz} />)
      ) : (
        <div className="rounded-card border border-line bg-surface p-6 text-center">
          <p className="font-medium">{emptyText(category?.name)}</p>
          <LoginButton
            label={startLabel(category?.name)}
            reason="Log in to start a plan"
            className="mt-4 min-h-11 w-full rounded-card bg-accent font-semibold text-accent-ink"
          />
        </div>
      )}
      <BrowseActivities categories={categories ?? []} />
      <SafetyPromises />
      <LegalLinks className="pt-4" />
    </div>
  );
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <Feed searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
