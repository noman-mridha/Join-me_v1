"use client";

import Link from "next/link";
import { useLoginGate } from "@/components/auth/LoginGate";
import { Icon } from "@/components/ui/Icon";

/** Profile button in the top bar. Visitors see only the Log in button next to it. */
export function HeaderProfile() {
  const { signedIn } = useLoginGate();
  if (signedIn !== true) return null;
  return (
    <Link
      href="/me"
      aria-label="My profile"
      className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent"
    >
      <Icon name="user" size={22} />
    </Link>
  );
}
