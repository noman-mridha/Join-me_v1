"use client";

import { blockUser } from "@/lib/actions/safety";
import type { Member } from "@/components/safety/ReportForm";

/** Confirm step for blocking. `next` is where to go after: the chats list or the plans feed. */
export function BlockForm({ member, next, onCancel }: { member: Member; next: "/chats" | "/"; onCancel: () => void }) {
  return (
    <form action={blockUser} className="space-y-4">
      <input type="hidden" name="userId" value={member.id} />
      <input type="hidden" name="next" value={next} />
      <p className="text-muted">
        You won&apos;t see each other&apos;s plans, profiles or messages, and any chat between you closes. They aren&apos;t told.
        You can unblock later from your profile.
      </p>
      <button type="submit" className="min-h-12 w-full rounded-card bg-red-700 font-semibold text-white">
        Block {member.first_name}
      </button>
      <button type="button" onClick={onCancel} className="min-h-11 w-full rounded-card border border-line">
        Cancel
      </button>
    </form>
  );
}
