import { leavePost } from "@/lib/actions/posts";

/** A quiet way out. You can join again while the plan is open. */
export function LeavePlan({ postId, back, label = "Can't make it? Leave plan" }: { postId: string; back: string; label?: string }) {
  return (
    <form action={leavePost} className="text-center">
      <input type="hidden" name="postId" value={postId} />
      <input type="hidden" name="back" value={back} />
      <button className="min-h-11 px-3 text-sm text-muted underline underline-offset-2">{label}</button>
    </form>
  );
}
