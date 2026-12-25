import { Suspense } from "react";
import { FreeGrid } from "@/components/quiet/FreeGrid";
import { FREE_FOR, OLD_FREE_FOR } from "@/lib/constants";
import { getMe, getViewer } from "@/lib/me";
import { GridSkeleton } from "@/components/ui/Skeleton";

/** "This evening · In person, Mirpur", for a status you already set. */
function tapLabel(freeFor: string, mode: string, area: string | null): string {
  const when = FREE_FOR.find((f) => f.value === freeFor)?.label ?? OLD_FREE_FOR[freeFor] ?? "";
  const how = mode === "online" ? "Online" : area ? `In person, ${area}` : "In person";
  return [when, how].filter(Boolean).join(" · ");
}

async function Tiles() {
  const viewer = await getViewer();
  const { data: categories } = await viewer.supabase
    .from("categories")
    .select("id, slug, emoji, quiet_phrase")
    .eq("is_system", true)
    .order("sort_order");
  if (!viewer.userId) return <FreeGrid categories={categories ?? []} taps={{}} areas={[]} guest />;

  const { supabase, userId } = await getMe();
  const [{ data: overview }, { data: taps }, { data: me }, { data: interests }, { data: areas }] = await Promise.all([
    supabase.rpc("get_free_overview"),
    supabase
      .from("quiet_taps")
      .select("id, category_id, match_id, free_for, mode, areas(name)")
      .eq("user_id", userId)
      .is("withdrawn_at", null)
      .gt("expires_at", new Date().toISOString()),
    supabase.from("profiles").select("area_id").eq("id", userId).maybeSingle(),
    supabase.from("profile_interests").select("category_id").eq("profile_id", userId),
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
  ]);
  const counts = Object.fromEntries((overview ?? []).map((o) => [o.category_id, { free: o.free_now, plans: o.open_plans }]));
  const tapFor = Object.fromEntries(
    (taps ?? []).map((t) => [
      t.category_id,
      { id: t.id, matchId: t.match_id, endsLabel: tapLabel(t.free_for, t.mode, t.areas?.name ?? null) },
    ]),
  );
  return (
    <FreeGrid
      categories={categories ?? []}
      taps={tapFor}
      counts={counts}
      mine={(interests ?? []).map((i) => i.category_id)}
      areas={areas ?? []}
      homeArea={me?.area_id ?? null}
    />
  );
}

export default function QuietPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Free? Tap what you&apos;d enjoy.</h1>
        <p className="mt-1 text-muted">Names stay hidden until everyone says yes.</p>
        <details className="mt-2 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-accent">How it works</summary>
          <ul className="list-disc space-y-1 pl-5 text-muted">
            <li>Pick when you&apos;re free, and online or in person.</li>
            <li>Tap an activity. Nobody sees your name. We only count.</li>
            <li>When 2 to 4 people are free for the same thing at the same time, we ask each of you if you want to connect.</li>
            <li>If everyone says yes, you get a group chat with first names. If anyone says no, nobody is told who.</li>
            <li>Your status goes away by itself when the time ends.</li>
          </ul>
        </details>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <Tiles />
      </Suspense>
    </div>
  );
}
