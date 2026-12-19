"use client";

import { MemberLink } from "@/components/auth/LoginGate";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: "🏠", reason: "" },
  { href: "/quiet", label: "I'm free", icon: "🙋", reason: "" },
  { href: "/new", label: "Post", icon: "＋", primary: true, reason: "Log in to post a plan" },
  { href: "/chats", label: "Chats", icon: "💬", reason: "Log in to see your chats" },
  { href: "/me", label: "Me", icon: "🙂", reason: "Log in to see your profile" },
] as const;

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function Tabs({ pathname }: { pathname: string | null }) {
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
                <span className="flex size-10 items-center justify-center rounded-full bg-accent text-xl text-accent-ink shadow-sm">
                  {tab.icon}
                </span>
              ) : (
                <span aria-hidden className="text-xl leading-none">
                  {tab.icon}
                </span>
              )}
              <span>{tab.label}</span>
            </MemberLink>
          </li>
        );
      })}
    </ul>
  );
}

/** The same links as a list down the left side, for wide screens. */
function Side({ pathname }: { pathname: string | null }) {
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
                <span aria-hidden className="text-lg leading-none">
                  {tab.icon}
                </span>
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
              <span aria-hidden className="text-xl leading-none">
                {tab.icon}
              </span>
              {tab.label}
            </MemberLink>
          </li>
        );
      })}
    </ul>
  );
}

/** Tabs with the current page highlighted. */
export function TabBarLinks() {
  return <Tabs pathname={usePathname()} />;
}

/** Shown while the current page is still unknown (no tab highlighted). */
export function TabBarFallback() {
  return <Tabs pathname={null} />;
}

/** Side menu with the current page highlighted. */
export function SideNavLinks() {
  return <Side pathname={usePathname()} />;
}

export function SideNavFallback() {
  return <Side pathname={null} />;
}
