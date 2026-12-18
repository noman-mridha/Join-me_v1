import { Suspense } from "react";
import { NewPostForm } from "@/components/post/NewPostForm";
import { getMe } from "@/lib/me";
import { dhakaAt, dhakaLocalNow } from "@/lib/time";

async function NewPost() {
  const { supabase, areaId } = await getMe();
  const [{ data: categories }, { data: areas }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, slug, name, emoji, supports_online, supports_offline")
      .eq("is_system", true)
      .order("sort_order"),
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
  ]);
  return (
    <NewPostForm
      categories={categories ?? []}
      areas={areas ?? []}
      myArea={areaId}
      tonightOpen={dhakaAt(19) > new Date()}
      minLocal={dhakaLocalNow()}
    />
  );
}

export default function NewPostPage() {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Start a plan</h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <NewPost />
      </Suspense>
    </>
  );
}
