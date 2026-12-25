import { Suspense } from "react";
import { FreeGrid } from "@/components/quiet/FreeGrid";
import { getMe, getViewer } from "@/lib/me";
import { friendlyTime } from "@/lib/time";
import { GridSkeleton } from "@/components/ui/Skeleton";

/** "Until 9:40 PM today", "Until the end of today", "Until Fri 26 Dec, 8 PM". */
function endsLabel(freeFor: string, expiresAt: string, tz: string): string {
  if (freeFor === "today") return "Until the end of today";
  return `Until ${friendlyTime(expiresAt, tz)}`;
}

async function Tiles() {
  const viewer = await getViewer();
  const { data: categories } = await viewer.supabase
    .from("categories")
    .select("id, slug, emoji, quiet_phrase")
    .eq("is_system", true)
    .order("sort_order");
  if (!viewer.userId) return <FreeGrid categories={categories ?? []} taps={{}} guest />;

  const { supabase, userId, timeZone } = await getMe();
  const { data: overview } = await supabase.rpc("get_free_overview");
  const counts = Object.fromEntries((overview ?? []).map((o) => [o.category_id, { free: o.free_now, plans: o.open_plans }]));
  const { data: taps } = await supabase
    .from("quiet_taps")
    .select("id, category_id, match_id, expires_at, free_for")
    .eq("user_id", userId)
    .is("withdrawn_at", null)
    .gt("expires_at", new Date().toISOString());
  const tapFor = Object.fromEntries(
    (taps ?? []).map((t) => [
      t.category_id,
      { id: t.id, matchId: t.match_id, endsLabel: endsLabel(t.free_for, t.expires_at, timeZone) },
    ]),
  );
  return <FreeGrid categories={categories ?? []} taps={tapFor} counts={counts} />;
}

export default function QuietPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Free? Say so quietly.</h1>
        <p className="mt-1 text-muted">
          Nobody sees your name. We only count. When 2 or more people are free for the same thing, we&apos;ll ask if
          you want to connect. Your status goes away by itself when the time ends.
        </p>
      </div>
      <Suspense fallback={<GridSkeleton />}>
        <Tiles />
      </Suspense>
    </div>
  );
}
