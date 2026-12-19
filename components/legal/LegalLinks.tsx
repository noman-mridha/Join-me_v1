import Link from "next/link";

/** Small footer links to the Terms, Privacy Policy and Community rules. */
export function LegalLinks({ className = "" }: { className?: string }) {
  const link = "inline-flex min-h-11 items-center px-2 underline-offset-2 hover:underline";
  return (
    <nav aria-label="About Join Me" className={`flex flex-wrap justify-center text-sm text-muted ${className}`}>
      <Link href="/rules" className={link}>
        Community rules
      </Link>
      <Link href="/privacy" className={link}>
        Privacy
      </Link>
      <Link href="/terms" className={link}>
        Terms
      </Link>
    </nav>
  );
}
