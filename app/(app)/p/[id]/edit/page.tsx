import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EditPlanForm } from "@/components/plan/EditPlanForm";
import { EmptyState } from "@/components/ui/EmptyState";
import { getMe } from "@/lib/me";
import { localNow, planTime, zoneName } from "@/lib/time";
import { FormSkeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "Edit plan · Join Me", robots: { index: false } };

async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId, timeZone } = await getMe();
  const valid = /^[0-9a-f-]{36}$/i.test(id);
  const [{ data: post }, { data: areas }, { count }, { count: waiting }] = valid
    ? await Promise.all([
        supabase
          .from("posts")
          .select("id, host_id, title, mode, area_id, starts_at, ends_at, time_kind, status, needs_approval, max_people")
          .eq("id", id)
          .maybeSingle(),
        supabase.from("areas").select("id, name").eq("is_active", true).order("name"),
        supabase.from("post_joins").select("user_id", { count: "exact", head: true }).eq("post_id", id).neq("status", "left"),
        supabase.from("waitlist").select("user_id", { count: "exact", head: true }).eq("post_id", id),
      ])
    : [{ data: null }, { data: [] }, { count: 0 }, { count: 0 }];

  const open = post && post.host_id === userId && post.status === "active" && new Date(post.ends_at) > new Date();
  if (!post || !open) {
    return (
      <>
        <EmptyState emoji="✏️" title="You can't edit this plan" text="Only the host can edit a plan while it's still open." />
        <Link href={valid ? `/p/${id}` : "/"} className="mt-4 block text-center text-muted underline">
          Back
        </Link>
      </>
    );
  }

  return (
    <EditPlanForm
      postId={post.id}
      title={post.title}
      mode={post.mode}
      areaId={post.area_id}
      areas={areas ?? []}
      currentTime={planTime(post.starts_at, post.time_kind, timeZone)}
      minLocal={localNow(timeZone)}
      zone={zoneName(timeZone)}
      joined={count ?? 0}
      needsApproval={post.needs_approval}
      maxPeople={post.max_people}
      waiting={waiting ?? 0}
    />
  );
}

export default function EditPlanPage({ params }: PageProps<"/p/[id]/edit">) {
  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">Edit plan</h1>
      <Suspense fallback={<FormSkeleton />}>
        <Edit params={params} />
      </Suspense>
    </>
  );
}
