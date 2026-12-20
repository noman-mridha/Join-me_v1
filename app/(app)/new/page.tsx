import { Suspense } from "react";
import { NewPostForm } from "@/components/post/NewPostForm";
import { getMe } from "@/lib/me";
import { localNow, zoneName } from "@/lib/time";
import { GridSkeleton } from "@/components/ui/Skeleton";

async function NewPost({ searchParams }: { searchParams: Promise<{ c?: string | string[] }> }) {
  const { c } = await searchParams;
  const { supabase, areaId, timeZone } = await getMe();
  const [{ data: categories }, { data: areas }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, slug, name, emoji, supports_online, supports_offline")
      .eq("is_system", true)
      .order("sort_order"),
    supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
  ]);
  // "Start a chess plan" from an empty feed picks Chess for you.
  const initialCategoryId = categories?.find((x) => x.slug === c)?.id ?? null;
  return (
    <NewPostForm
      initialCategoryId={initialCategoryId}
      categories={categories ?? []}
      areas={areas ?? []}
      myArea={areaId}
      minLocal={localNow(timeZone)}
      zone={zoneName(timeZone)}
    />
  );
}

export default function NewPostPage({ searchParams }: PageProps<"/new">) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Start a plan</h1>
      <Suspense fallback={<GridSkeleton />}>
        <NewPost searchParams={searchParams} />
      </Suspense>
    </>
  );
}
