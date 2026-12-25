import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProfileView } from "@/components/profile/ProfileView";
import { EmptyState } from "@/components/ui/EmptyState";
import { getMe } from "@/lib/me";
import { ProfileSkeleton } from "@/components/ui/Skeleton";

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, userId, timeZone } = await getMe();
  if (id === userId) redirect("/me");
  const valid = /^[0-9a-f-]{36}$/i.test(id);
  const view = valid ? await ProfileView({ supabase, userId: id, viewerId: userId, showSafety: true, tz: timeZone }) : null;
  return (
    view ?? (
      <>
        <EmptyState emoji="🙂" title="This profile isn't available" text="It may have been removed." />
        <Link href="/" className="mt-4 block text-center text-muted underline">
          Back to plans
        </Link>
      </>
    )
  );
}

export default function UserPage({ params }: PageProps<"/u/[id]">) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}
