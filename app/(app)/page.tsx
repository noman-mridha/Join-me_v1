import Link from "next/link";
import { Suspense } from "react";
import { AreaPicker } from "@/components/feed/AreaPicker";
import { FilterRow } from "@/components/feed/FilterRow";
import { HostPrompt } from "@/components/feed/HostPrompt";
import { PostCard } from "@/components/feed/PostCard";
import { SocialProofStrip } from "@/components/feed/SocialProofStrip";
import { getFeedAreaId, getMe } from "@/lib/me";
import { isoDaysAgo } from "@/lib/time";

type Search = { c?: string; m?: string };

async function Feed({ searchParams }: { searchParams: Promise<Search> }) {
  const { c, m } = await searchParams;
  const mode = m === "online" || m === "offline" ? m : undefined;
  const { supabase, userId, areaId: myArea } = await getMe();
  const areaId = await getFeedAreaId(myArea);
  const weekAgo = isoDaysAgo(7);

  const [{ data: areas }, { data: categories }, { data: events }, { data: prompt }] = await Promise.all([
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
    supabase.from("categories").select("id, slug, name, emoji, quiet_phrase").eq("is_system", true).order("sort_order"),
    supabase
      .from("activity_events")
      .select("verb, people_count, category_id, area_id")
      .gte("happened_at", weekAgo)
      .order("happened_at", { ascending: false })
      .limit(10),
    supabase
      .from("posts")
      .select("id, category_id")
      .eq("host_id", userId)
      .eq("status", "active")
      .is("meetup_happened", null)
      .lte("starts_at", isoDaysAgo(0))
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const category = categories?.find((x) => x.slug === c);
  const { data: posts } = await supabase.rpc("get_feed", {
    p_area_id: areaId,
    p_category_id: category?.id,
    p_mode: mode,
  });

  // Chat links for plans I've joined
  const joinedIds = (posts ?? []).filter((p) => p.i_joined).map((p) => p.id);
  const { data: chats } = joinedIds.length
    ? await supabase.from("conversations").select("id, post_id").eq("join_user_id", userId).in("post_id", joinedIds)
    : { data: [] };
  const chatFor = new Map((chats ?? []).map((x) => [x.post_id, x.id]));

  const catName = new Map((categories ?? []).map((x) => [x.id, x]));
  const areaName = new Map((areas ?? []).map((x) => [x.id, x.name]));
  const lines = (events ?? []).map((e) => {
    const cat = catName.get(e.category_id);
    const where = e.area_id ? ` in ${areaName.get(e.area_id)}` : " online";
    return e.verb === "met"
      ? `${e.people_count} people just met for ${cat?.name.toLowerCase()}${where}`
      : `${e.people_count} people planned to ${cat?.quiet_phrase}${where}`;
  });
  const promptCat = prompt ? catName.get(prompt.category_id) : undefined;

  return (
    <div className="space-y-4">
      <AreaPicker areas={areas ?? []} value={areaId} />
      <SocialProofStrip lines={lines} />
      {prompt && <HostPrompt postId={prompt.id} activity={promptCat?.name.toLowerCase() ?? "your plan"} />}
      <FilterRow categories={categories ?? []} c={category?.slug} m={mode} />
      {posts && posts.length > 0 ? (
        posts.map((p) => <PostCard key={p.id} post={p} me={userId} chatId={chatFor.get(p.id)} />)
      ) : (
        <div className="rounded-card border border-line bg-surface p-6 text-center">
          <p className="font-medium">No plans nearby yet. Start one, or try a quiet tap.</p>
          <div className="mt-4 flex gap-2">
            <Link href="/new" className="flex min-h-11 flex-1 items-center justify-center rounded-card bg-accent font-semibold text-accent-ink">
              Start a plan
            </Link>
            <Link href="/quiet" className="flex min-h-11 flex-1 items-center justify-center rounded-card border border-line font-medium">
              Quiet tap
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<p className="mt-8 text-center text-muted">Loading plans…</p>}>
      <Feed searchParams={searchParams as Promise<Search>} />
    </Suspense>
  );
}
