import Link from "next/link";
import { Suspense } from "react";
import { LoginGateProvider, MemberLink } from "@/components/auth/LoginGate";
import { PHONE_LOGIN } from "@/lib/env";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { TabBarFallback, TabBarLinks } from "@/components/ui/TabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LoginGateProvider phoneEnabled={PHONE_LOGIN}>
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <Link href="/" className="text-xl font-bold tracking-tight">
            Join <span className="text-accent">Me</span>
          </Link>
          <div className="flex items-center gap-1">
          <Suspense fallback={<span className="size-11" />}>
            <NotificationBell />
          </Suspense>
          <MemberLink
            href="/me"
            reason="Log in to see your profile"
            aria-label="My profile"
            className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-lg"
          >
            🙂
          </MemberLink>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-4">{children}</main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <Suspense fallback={<TabBarFallback />}>
          <TabBarLinks />
        </Suspense>
      </nav>
    </div>
    </LoginGateProvider>
  );
}
