import { LoginButton } from "@/components/auth/LoginGate";
import { followActivity, unfollowActivity } from "@/lib/actions/follow";

const button = "min-h-12 w-full rounded-card border border-line bg-surface px-4 font-medium";

/** "Tell me about new chess plans": a notice in the app when someone posts one. */
export function FollowActivity({
  categoryId,
  slug,
  name,
  following,
  member,
}: {
  categoryId: number;
  slug: string;
  name: string;
  following: boolean;
  member: boolean;
}) {
  const label = `Tell me about new ${name} plans`;
  if (!member) return <LoginButton label={`🔔 ${label}`} reason="Log in to hear about new plans" className={button} />;
  if (following) {
    return (
      <form action={unfollowActivity} className="flex items-center gap-3 rounded-card bg-accent-soft p-3 text-sm">
        <input type="hidden" name="categoryId" value={categoryId} />
        <input type="hidden" name="slug" value={slug} />
        <p className="flex-1">🔔 You&apos;ll get a notice when someone posts a {name} plan.</p>
        <button className="min-h-11 px-2 font-medium text-muted underline underline-offset-2">Stop</button>
      </form>
    );
  }
  return (
    <form action={followActivity}>
      <input type="hidden" name="categoryId" value={categoryId} />
      <input type="hidden" name="slug" value={slug} />
      <button className={button}>🔔 {label}</button>
    </form>
  );
}
