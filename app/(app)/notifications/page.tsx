import Link from "next/link";
import { Suspense } from "react";
import { BrowserAlerts } from "@/components/notifications/BrowserAlerts";
import { MarkRead } from "@/components/notifications/MarkRead";
import { EmptyState } from "@/components/ui/EmptyState";
import { getMe } from "@/lib/me";
import { friendlyTime } from "@/lib/time";
import { ListSkeleton } from "@/components/ui/Skeleton";

const ICONS: Record<string, string> = {
  join: "👋",
  join_confirmed: "✅",
  quiet_match: "🤫",
  match_confirmed: "🎉",
  match_cancelled: "🌙",
  join_left: "🚪",
  plan_cancelled: "🗓️",
  plan_changed: "✏️",
  join_request: "🙋",
  join_accepted: "✅",
  join_declined: "🌙",
  waitlist_in: "🎟️",
  join_removed: "🚫",
  plan_reminder: "⏰",
  new_plan: "🔔",
  meet_again: "💫",
  free_ended: "🌙",
  new_report: "🚩",
  new_feedback: "💬",
};

/** Only links inside the app, never anywhere else. */
function safeLink(link: string | null) {
  return link && /^\/[a-z0-9/_-]*$/i.test(link) ? link : null;
}

async function NotificationList() {
  const { supabase, userId, timeZone } = await getMe();
  const { data: rows } = await supabase
    .from("notifications")
    .select("id, kind, title, body, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (!rows || rows.length === 0) {
    return <EmptyState emoji="🔔" title="Nothing new" text="When someone joins your plan or others are free for the same thing, you'll see it here." />;
  }
  return (
    <>
      <MarkRead />
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {rows.map((n) => {
          const href = safeLink(n.link);
          const inner = (
            <>
              <span aria-hidden className="text-2xl">
                {ICONS[n.kind] ?? "🔔"}
              </span>
              <div className="min-w-0 flex-1">
                <p className={n.read_at ? "font-medium" : "font-semibold"}>{n.title}</p>
                {n.body && <p className="text-sm text-muted">{n.body}</p>}
                <p className="text-xs text-muted">{friendlyTime(n.created_at, timeZone)}</p>
              </div>
              {!n.read_at && (
                <span className="size-2.5 shrink-0 rounded-full bg-accent">
                  <span className="sr-only">New</span>
                </span>
              )}
            </>
          );
          return (
            <li key={n.id}>
              {href ? (
                <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3">
                  {inner}
                </Link>
              ) : (
                <div className="flex min-h-16 items-center gap-3 px-4 py-3">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function NotificationsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Notifications</h1>
      <BrowserAlerts />
      <Suspense fallback={<ListSkeleton />}>
        <NotificationList />
      </Suspense>
    </div>
  );
}
