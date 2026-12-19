/** A Join a visitor tapped before logging in. Kept in this tab only, for 30 minutes,
 *  so a shared link with ?join=1 can never join a plan by itself. */
const KEY = "jm_pending_join";
const MAX_AGE_MS = 30 * 60 * 1000;

export function rememberPendingJoin(postId: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ postId, at: Date.now() }));
  } catch {}
}

/** True (once) if this tab tapped Join on this plan before logging in. */
export function takePendingJoin(postId: string): boolean {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return false;
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object") return false;
    const { postId: id, at } = v as { postId?: unknown; at?: unknown };
    if (id !== postId || typeof at !== "number" || Date.now() - at > MAX_AGE_MS) return false;
    sessionStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
