"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLoginGate } from "@/components/auth/LoginGate";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "@/components/ui/Icon";

/** Bell with the unread count. Updates live, and shows a browser notification if the user turned them on. */
export function NotificationBell() {
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const { signedIn, ask } = useLoginGate();
  // False while the page is first being matched to what the server sent, true after.
  // The login check can finish before this part is matched, so wait to swap in the button.
  const hydrated = useSyncExternalStore(subscribeNothing, () => true, () => false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    (async () => {
      const { data } = await supabase.auth.getClaims();
      const userId = data?.claims.sub;
      if (!userId || !active) return;
      const { count: unread } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null);
      if (!active) return;
      setCount(pathname === "/notifications" ? 0 : unread ?? 0);

      await supabase.realtime.setAuth();
      if (!active) return;
      channel = supabase
        .channel(`notifications:${userId}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
          (payload) => {
            setCount((n) => n + 1);
            const row = payload.new as { title: string; body: string | null };
            if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.hidden) {
              new Notification(row.title, { body: row.body ?? undefined, icon: "/icon-192.png" });
            }
          },
        )
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [pathname, signedIn]);

  if (hydrated && signedIn === false) {
    return (
      <button
        type="button"
        onClick={() => ask("Log in to Join Me")}
        className="min-h-11 rounded-full bg-accent px-4 text-sm font-semibold text-accent-ink"
      >
        Log in
      </button>
    );
  }

  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
      className="relative flex size-11 items-center justify-center rounded-full text-ink"
    >
      <Icon name="bell" size={22} />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-accent-ink">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}

function subscribeNothing() {
  return () => {};
}
