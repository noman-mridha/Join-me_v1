import { Suspense } from "react";
import { QuietTile } from "@/components/quiet/QuietTile";
import { getMe, getViewer } from "@/lib/me";
import { dhakaAt } from "@/lib/time";

function dhakaToday(): string {
  // dhakaAt(6) is 6 AM Dhaka today, i.e. 00:00 UTC of the Dhaka date.
  return dhakaAt(6).toISOString().slice(0, 10);
}

async function GuestTiles() {
  const { supabase } = await getViewer();
  const { data: categories } = await supabase
    .from("categories")
    .select("id, emoji, quiet_phrase")
    .eq("is_system", true)
    .order("sort_order");
  return (
    <div className="grid grid-cols-2 gap-3">
      {(categories ?? []).map((c) => (
        <QuietTile key={c.id} categoryId={c.id} emoji={c.emoji} phrase={c.quiet_phrase} tap={null} guest />
      ))}
    </div>
  );
}

async function Tiles() {
  if (!(await getViewer()).userId) return <GuestTiles />;
  const { supabase, userId, areaId } = await getMe();
  const [{ data: categories }, { data: area }, { data: taps }] = await Promise.all([
    supabase.from("categories").select("id, emoji, quiet_phrase, supports_offline").eq("is_system", true).order("sort_order"),
    supabase.from("areas").select("name").eq("id", areaId).single(),
    supabase
      .from("quiet_taps")
      .select("id, category_id, match_id")
      .eq("user_id", userId)
      .eq("for_date", dhakaToday())
      .is("withdrawn_at", null)
      .gt("expires_at", new Date().toISOString()),
  ]);
  const tapFor = new Map((taps ?? []).map((t) => [t.category_id, { id: t.id, matchId: t.match_id }]));

  return (
    <>
      <p className="text-sm text-muted">
        Near <span className="font-medium text-ink">{area?.name}</span>. You can change your area on your profile.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {(categories ?? []).map((c) => (
          <QuietTile key={c.id} categoryId={c.id} emoji={c.emoji} phrase={c.quiet_phrase} tap={tapFor.get(c.id) ?? null} />
        ))}
      </div>
    </>
  );
}

export default function QuietPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Free tonight? Tap quietly.</h1>
        <p className="mt-1 text-muted">
          Nobody sees your name. We only count. If 2 or more people nearby tap the same thing, we&apos;ll ask if you want
          to meet.
        </p>
      </div>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Tiles />
      </Suspense>
    </div>
  );
}
