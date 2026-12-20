/** Grey shapes shown while a page loads, so it's clear something is coming. */

function Bar({ className = "" }: { className?: string }) {
  return <div className={`rounded-full bg-line ${className}`} />;
}

function Loading({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="animate-pulse space-y-4">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="space-y-4">
        {children}
      </div>
    </div>
  );
}

function CardShape() {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex gap-3">
        <div className="size-9 shrink-0 rounded-full bg-line" />
        <div className="flex-1 space-y-2 pt-1">
          <Bar className="h-4 w-3/4" />
          <Bar className="h-3 w-1/2" />
          <Bar className="h-3 w-2/5" />
        </div>
      </div>
      <div className="mt-4 h-12 rounded-card bg-line" />
    </div>
  );
}

/** Home: the filter row and three plan cards. */
export function FeedSkeleton() {
  return (
    <Loading label="Loading plans…">
      <div className="h-10 rounded-card bg-line" />
      <div className="flex items-center justify-between">
        <div className="h-11 w-28 rounded-full bg-line" />
        <Bar className="h-3 w-16" />
      </div>
      <CardShape />
      <CardShape />
      <CardShape />
    </Loading>
  );
}

/** A plan page: title, the details box and the main button. */
export function PlanSkeleton() {
  return (
    <Loading label="Loading plan…">
      <div className="flex gap-3">
        <div className="size-12 rounded-full bg-line" />
        <div className="flex-1 space-y-2 pt-1">
          <Bar className="h-3 w-1/4" />
          <Bar className="h-6 w-2/3" />
        </div>
      </div>
      <div className="space-y-4 rounded-card border border-line bg-surface p-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-6">
            <Bar className="h-4 w-14" />
            <Bar className="h-4 w-1/2" />
          </div>
        ))}
      </div>
      <div className="h-12 rounded-card bg-line" />
    </Loading>
  );
}

/** Lists like chats and notifications. */
export function ListSkeleton({ label = "Loading…", rows = 4 }: { label?: string; rows?: number }) {
  return (
    <Loading label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
          <div className="size-10 shrink-0 rounded-full bg-line" />
          <div className="flex-1 space-y-2">
            <Bar className="h-4 w-2/3" />
            <Bar className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </Loading>
  );
}

/** A profile: photo, name and a few lines. */
export function ProfileSkeleton({ label = "Loading profile…" }: { label?: string }) {
  return (
    <Loading label={label}>
      <div className="flex flex-col items-center gap-3 pt-4">
        <div className="size-20 rounded-full bg-line" />
        <Bar className="h-5 w-32" />
        <Bar className="h-3 w-48" />
      </div>
      <div className="h-24 rounded-card bg-line" />
      <div className="h-24 rounded-card bg-line" />
    </Loading>
  );
}

/** Tiles, like the I'm free grid or the activity picker. */
export function GridSkeleton({ label = "Loading…", tiles = 8 }: { label?: string; tiles?: number }) {
  return (
    <Loading label={label}>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: tiles }, (_, i) => (
          <div key={i} className="aspect-square rounded-card bg-line" />
        ))}
      </div>
      <div className="h-12 rounded-card bg-line" />
    </Loading>
  );
}

/** A form: a few fields and a button. */
export function FormSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <Loading label={label}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2">
          <Bar className="h-3 w-24" />
          <div className="h-12 rounded-card bg-line" />
        </div>
      ))}
      <div className="h-12 rounded-card bg-line" />
    </Loading>
  );
}
