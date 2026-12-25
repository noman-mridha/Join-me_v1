import Link from "next/link";
import { Suspense } from "react";
import { HeaderProfile } from "@/components/auth/HeaderProfile";
import { LoginGateProvider } from "@/components/auth/LoginGate";
import { PHONE_LOGIN } from "@/lib/env";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { InstallPrompt } from "@/components/install/InstallPrompt";
import { SideNavFallback, SideNavLinks, TabBarFallback, TabBarLinks } from "@/components/ui/TabBar";
import { Logo } from "@/components/ui/Logo";
import { BannedNotice } from "@/components/safety/BannedNotice";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <LoginGateProvider phoneEnabled={PHONE_LOGIN}>
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4 lg:max-w-5xl lg:px-6">
          <Link href="/" className="text-xl font-bold tracking-tight">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
          <Suspense fallback={<span className="size-11" />}>
            <NotificationBell />
          </Suspense>
          <HeaderProfile />
          </div>
        </div>
      </header>

      {/* Phones: one column with the tab bar below. Wide screens: a side menu on the left. */}
      <div className="flex w-full flex-1 lg:mx-auto lg:max-w-5xl lg:gap-10 lg:px-6">
        <nav aria-label="Main" className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-14 pt-6">
            <Suspense fallback={<SideNavFallback />}>
              <SideNavLinks />
            </Suspense>
          </div>
        </nav>
        <main className="mx-auto w-full max-w-md flex-1 px-4 pb-28 pt-4 lg:mx-0 lg:max-w-xl lg:px-0 lg:pb-12 lg:pt-6">
          <Suspense fallback={null}>
            <BannedNotice />
          </Suspense>
          <Suspense fallback={null}>
            <InstallPrompt />
          </Suspense>
          {children}
        </main>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <Suspense fallback={<TabBarFallback />}>
          <TabBarLinks />
        </Suspense>
      </nav>
    </div>
    </LoginGateProvider>
  );
}
