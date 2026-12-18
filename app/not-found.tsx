import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 pt-16 text-center">
      <div aria-hidden className="text-4xl">🧭</div>
      <h1 className="mt-3 text-lg font-semibold">We couldn&apos;t find that page</h1>
      <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-card bg-accent px-5 font-semibold text-accent-ink">
        Back to plans
      </Link>
    </main>
  );
}
