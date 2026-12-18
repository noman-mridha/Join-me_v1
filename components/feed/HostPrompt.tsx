import { markMeetup } from "@/lib/actions/posts";

/** "Did you meet for chess?" Answers feed the anonymous strip. */
export function HostPrompt({ postId, activity }: { postId: string; activity: string }) {
  const btn = "min-h-11 flex-1 rounded-card font-semibold";
  return (
    <form action={markMeetup} className="rounded-card border border-accent bg-surface p-4">
      <input type="hidden" name="postId" value={postId} />
      <p className="font-medium">Did you meet for {activity}?</p>
      <div className="mt-3 flex gap-2">
        <button name="happened" value="yes" className={`${btn} bg-accent text-accent-ink`}>
          Yes
        </button>
        <button name="happened" value="no" className={`${btn} border border-line`}>
          No
        </button>
      </div>
    </form>
  );
}
