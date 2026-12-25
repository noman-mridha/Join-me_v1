import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginButton } from "@/components/auth/LoginGate";
import { PostCard } from "@/components/feed/PostCard";
import { ShareButton } from "@/components/plan/ShareButton";
import { FollowActivity } from "@/components/feed/FollowActivity";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { publicDb } from "@/lib/public-db";
import { getViewer } from "@/lib/me";
import { viewerTimeZone } from "@/lib/tz";

const SLUG = /^[a-z0-9-]{2,40}$/;

async function loadCategory(slug: string) {
  if (!SLUG.test(slug)) return null;
  const { data } = await publicDb()
    .from("categories")
    .select("id, slug, name, emoji, quiet_phrase")
    .eq("slug", slug)
    .eq("is_system", true)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: PageProps<"/a/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = await loadCategory(slug);
  if (!cat) return { title: "Not found · Join Me", robots: { index: false } };
  const description = `Find people to ${cat.quiet_phrase}, in person or online. See open ${cat.name.toLowerCase()} plans, tap Join and chat. Free, adults only.`;
  return {
    title: `${cat.name}: find people to ${cat.quiet_phrase} · Join Me`,
    description,
    alternates: { canonical: `/a/${cat.slug}` },
    openGraph: { title: `${cat.name} on Join Me`, description, type: "website" },
  };
}

async function Activity({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = await loadCategory(slug);
  if (!cat) {
    return (
      <>
        <EmptyState emoji="🧭" title="This activity isn't here" text="It may have a different name." />
        <Link href="/" className="mt-4 block text-center text-muted underline">
          See all plans
        </Link>
      </>
    );
  }
  const viewer = await getViewer();
  const tz = await viewerTimeZone();
  const { data: posts } = await publicDb().rpc("get_public_feed", { p_category_id: cat.id });
  const member = Boolean(viewer.userId);
  const { data: follow } = member
    ? await viewer.supabase.from("activity_follows").select("category_id").eq("category_id", cat.id).maybeSingle()
    : { data: null };
  const start = `Start a ${cat.name.toLowerCase()} plan`;

  return (
    <div className="space-y-4">
      <header className="rounded-card border border-accent/40 bg-accent-soft p-4">
        <p aria-hidden className="text-3xl">
          {cat.emoji}
        </p>
        <h1 className="mt-1 text-xl font-semibold">{cat.name}: find people to {cat.quiet_phrase}</h1>
        <p className="mt-1 text-sm">
          Join someone&apos;s plan or post your own, for now or any time. Chat to agree the details, then meet in a
          public place or play online.
        </p>
      </header>

      <h2 className="font-semibold">
        Open {cat.name.toLowerCase()} plans <span className="font-normal text-muted">· {posts?.length ?? 0}</span>
      </h2>
      {posts && posts.length > 0 ? (
        posts.map((p) => <PostCard key={p.id} post={p} guest tz={tz} />)
      ) : (
        <p className="rounded-card border border-line bg-surface p-4 text-center text-muted">
          No {cat.name.toLowerCase()} plans right now. Be the first to post one.
        </p>
      )}

      {member ? (
        <Link
          href={`/new?c=${cat.slug}`}
          className="flex min-h-12 items-center justify-center rounded-card bg-accent px-4 font-semibold text-accent-ink"
        >
          {start}
        </Link>
      ) : (
        <LoginButton
          label={start}
          reason="Log in to start a plan"
          className="min-h-12 w-full rounded-card bg-accent px-4 font-semibold text-accent-ink"
        />
      )}
      <FollowActivity
        categoryId={cat.id}
        slug={cat.slug}
        name={cat.name.toLowerCase()}
        following={Boolean(follow)}
        member={member}
      />
      <ShareButton
        title={cat.name}
        path={`/a/${cat.slug}`}
        text={`Find people to ${cat.quiet_phrase} on Join Me`}
        label="Share this page"
      />
      <Link href={`/?c=${cat.slug}`} className="block text-center text-sm text-accent underline">
        See {cat.name.toLowerCase()} plans on Home
      </Link>
    </div>
  );
}

export default function ActivityPage({ params }: PageProps<"/a/[slug]">) {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <Activity params={params} />
    </Suspense>
  );
}
