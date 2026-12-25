"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { LoginForm } from "@/components/auth/LoginForm";
import { Sheet } from "@/components/ui/Sheet";
import { createClient } from "@/lib/supabase/client";
import { rememberPendingJoin } from "@/lib/pending-join";

type Gate = { signedIn: boolean | null; ask: (reason?: string, next?: string) => void };
const GateContext = createContext<Gate>({ signedIn: null, ask: () => {} });

/** Visitors can look around. Any action opens this "log in to continue" sheet. */
export function LoginGateProvider({ phoneEnabled, children }: { phoneEnabled: boolean; children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [next, setNext] = useState("/");

  useEffect(() => {
    const supabase = createClient();
    void supabase.auth.getClaims().then(({ data }) => setSignedIn(Boolean(data?.claims.sub)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  const router = useRouter();
  const done = useCallback(
    (to: string) => {
      setReason(null);
      setSignedIn(true);
      router.push(to);
      router.refresh();
    },
    [router],
  );

  const ask = useCallback((why?: string, to?: string) => {
    setNext(to ?? window.location.pathname + window.location.search);
    setReason(why ?? "Log in to continue");
  }, []);

  return (
    <GateContext.Provider value={{ signedIn, ask }}>
      {children}
      <Sheet open={reason !== null} onClose={() => setReason(null)} title={reason ?? "Log in"}>
        <p className="text-muted">It takes under a minute. We&apos;ll email you a code. Others only see your first name and what you add to your profile.</p>
        {reason !== null && <LoginForm next={next} phoneEnabled={phoneEnabled} onDone={done} />}
      </Sheet>
    </GateContext.Provider>
  );
}

export function useLoginGate() {
  return useContext(GateContext);
}

/** A link for members; for visitors it opens the log-in sheet instead. */
export function MemberLink({
  href,
  reason,
  className,
  children,
  ...rest
}: { href: string; reason: string; className?: string; children: React.ReactNode } & Omit<
  React.ComponentProps<typeof Link>,
  "href"
>) {
  const { signedIn, ask } = useLoginGate();
  return (
    <Link
      href={href}
      className={className}
      onClick={(e) => {
        if (signedIn === false && reason) {
          e.preventDefault();
          ask(reason);
        }
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}

/** A full-width button that asks a visitor to log in, e.g. "Join".
 *  With joinPostId, the Join carries on by itself once they are logged in. */
export function LoginButton({
  label,
  reason,
  className,
  joinPostId,
  next,
}: {
  label: string;
  reason: string;
  className?: string;
  joinPostId?: string;
  /** Where to land after logging in, when it isn't a Join. */
  next?: string;
}) {
  const { ask } = useLoginGate();
  return (
    <button
      type="button"
      onClick={() => {
        if (joinPostId) {
          rememberPendingJoin(joinPostId);
          ask(reason, `/p/${joinPostId}?join=1`);
        } else {
          ask(reason, next);
        }
      }}
      className={className}
    >
      {label}
    </button>
  );
}
