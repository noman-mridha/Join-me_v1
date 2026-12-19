"use client";

import { setFeedArea } from "@/lib/actions/posts";

/** "Near: Dhanmondi" or "Anywhere". Optional; saves the choice in a cookie so the feed remembers it. */
export function AreaPicker({ areas, value }: { areas: { id: number; name: string }[]; value: number | null }) {
  return (
    <form action={setFeedArea} className="flex items-center gap-2 text-sm text-muted">
      <label htmlFor="feed-area">Area</label>
      <select
        id="feed-area"
        name="areaId"
        defaultValue={value ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-h-11 rounded-full border border-line bg-surface px-3 text-base font-medium text-ink"
      >
        <option value="">Anywhere</option>
        {areas.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
    </form>
  );
}
