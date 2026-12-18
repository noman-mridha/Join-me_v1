"use client";

/** Friendly fallback when a page fails to load. */
export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mt-10 rounded-card border border-line bg-surface p-6 text-center">
      <div aria-hidden className="text-4xl">🌧️</div>
      <h1 className="mt-3 text-lg font-semibold">Something went wrong</h1>
      <p className="mt-1 text-muted">Check your internet connection and try again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 min-h-11 w-full rounded-card bg-accent font-semibold text-accent-ink"
      >
        Try again
      </button>
    </div>
  );
}
