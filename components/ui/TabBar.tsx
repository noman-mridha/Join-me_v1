"use client";

import { MemberLink, useLoginGate } from "@/components/auth/LoginGate";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Icon, type IconName } from "@/components/ui/Icon";

const TABS = [
  { href: "/", label: "Home", icon: "home", reason: "" },
  { href: "/quiet", label: "I'm free", icon: "free", reason: "" },
  { href: "/new", label: "Post", icon: "plus", primary: true, reason: "Log in to post a plan" },
  { href: "/chats", label: "Chats", icon: "chat", reason: "Log in to see your chats" },
  { href: "/me", label: "Me", icon: "user", reason: "Log in to see your profile" },
] as const satisfies readonly { href: string; label: string; icon: IconName; reason: string; primary?: boolean }[];

/** How many chats have messages you haven't read. Checks again on each page change, when you come back to the app, and every minute. */
function useUnreadChats(pathname: string | null, wide: boolean) {
  const { signedIn } = useLoginGate();
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    // The tab bar and the side menu are both on the page; only the one on screen asks.
    if (window.matchMedia("(min-width: 1024px)").matches !== wide) return;
    const supabase = createClient();
    let active = true;
    const load = async () => {
      const { data } = await supabase.rpc("get_my_chats");
      if (active) setCount((data ?? []).filter((c) => c.unread).length);
    };
    void load();
    const onShow = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onShow);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 60_000);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onShow);
      window.clearInterval(timer);
    };
  }, [signedIn, pathname, wide]);
  return signedIn ? count : 0;
}

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-accent-ink">
      {count > 9 ? "9+" : count}
    </span>
  );
}

const unreadLabel = (count: number) => (count > 0 ? `, ${count} unread` : "");

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function Tabs({ pathname, unread }: { pathname: string | null; unread: number }) {
  return (
    <ul className="mx-auto flex max-w-md items-stretch justify-around px-2">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.href);
        return (
          <li key={tab.href} className="flex-1">
            <MemberLink
              href={tab.href}
              reason={tab.reason}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
                active ? "font-semibold text-accent" : "text-muted"
              }`}
            >
              {"primary" in tab ? (
                <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-ink shadow-sm">
                  <Icon name={tab.icon} size={22} />
                </span>
              ) : (
                <span className="relative">
                  <Icon name={tab.icon} size={22} />
                  {tab.href === "/chats" && <Badge count={unread} />}
                </span>
              )}
              <span>
                {tab.label}
                {tab.href === "/chats" && <span className="sr-only">{unreadLabel(unread)}</span>}
              </span>
            </MemberLink>
          </li>
        );
      })}
    </ul>
  );
}

/** The same links as a list down the left side, for wide screens. */
function Side({ pathname, unread }: { pathname: string | null; unread: number }) {
  return (
    <ul className="space-y-1">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.href);
        if ("primary" in tab) {
          return (
            <li key={tab.href} className="py-2">
              <MemberLink
                href={tab.href}
                reason={tab.reason}
                aria-current={active ? "page" : undefined}
                className="flex min-h-12 items-center justify-center gap-2 rounded-card bg-accent px-4 font-semibold text-accent-ink shadow-sm"
              >
                <Icon name={tab.icon} size={20} />
                Post a plan
              </MemberLink>
            </li>
          );
        }
        return (
          <li key={tab.href}>
            <MemberLink
              href={tab.href}
              reason={tab.reason}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-card px-3 ${
                active ? "bg-accent-soft font-semibold text-accent" : "text-ink hover:bg-accent-soft/60"
              }`}
            >
              <span className="relative">
                <Icon name={tab.icon} size={22} />
                {tab.href === "/chats" && <Badge count={unread} />}
              </span>
              {tab.label}
              {tab.href === "/chats" && <span className="sr-only">{unreadLabel(unread)}</span>}
            </MemberLink>
          </li>
        );
      })}
    </ul>
  );
}

/** Tabs with the current page highlighted. */
export function TabBarLinks() {
  const pathname = usePathname();
  return <Tabs pathname={pathname} unread={useUnreadChats(pathname, false)} />;
}

/** Shown while the current page is still unknown (no tab highlighted). */
export function TabBarFallback() {
  return <Tabs pathname={null} unread={0} />;
}

/** Side menu with the current page highlighted. */
export function SideNavLinks() {
  const pathname = usePathname();
  return <Side pathname={pathname} unread={useUnreadChats(pathname, true)} />;
}

export function SideNavFallback() {
  return <Side pathname={null} unread={0} />;
}
