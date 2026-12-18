import { SUPABASE_URL } from "@/lib/env";

/** Only shows photos from our own avatars bucket; anything else falls back to the first letter. */
export function Avatar({ url, name, size = 40 }: { url: string | null; name: string | null; size?: number }) {
  const safe = url && url.startsWith(`${SUPABASE_URL}/storage/v1/object/public/avatars/`) ? url : null;
  const letter = (name ?? "?").slice(0, 1).toUpperCase();
  return safe ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safe}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full bg-accent-soft object-cover"
      style={{ width: size, height: size }}
    />
  ) : (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {letter}
    </span>
  );
}
