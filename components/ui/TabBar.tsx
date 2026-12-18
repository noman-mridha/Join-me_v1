"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/quiet", label: "Quiet", icon: "🤫" },
  { href: "/new", label: "Post", icon: "＋", primary: true },
  { href: "/chats", label: "Chats", icon: "💬" },
  { href: "/me", label: "Me", icon: "🙂" },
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
            <Link
              href={tab.href}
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
            </Link>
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
