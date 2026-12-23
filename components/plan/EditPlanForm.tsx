"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { updatePost } from "@/lib/actions/posts";
import type { FormState } from "@/lib/actions/profile";
import { SubmitButton } from "@/components/ui/Button";
import { FormError } from "@/components/ui/FormError";
import { LIMITS } from "@/lib/constants";

type Props = {
  postId: string;
  title: string;
  mode: "online" | "offline";
  areaId: number | null;
  areas: { id: number; name: string }[];
  /** How the plan's time reads now, e.g. "Today 7 PM". */
  currentTime: string;
  minLocal: string;
  zone: string;
  joined: number;
  needsApproval: boolean;
  maxPeople: number | null;
  waiting: number;
};

const field = "min-h-12 w-full rounded-card border border-line bg-surface px-4 text-base outline-none focus:border-accent";
const pill = "flex min-h-11 items-center justify-center rounded-full border border-line bg-surface px-4 text-sm peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-accent";

export function EditPlanForm({ postId, title, mode, areaId, areas, currentTime, minLocal, zone, joined, needsApproval, maxPeople, waiting }: Props) {
  const [state, action] = useActionState(updatePost, {} as FormState);
  const [when, setWhen] = useState<"keep" | "now" | "custom" | "flexible">("keep");
  const times = [
    ["keep", `Keep: ${currentTime}`],
    ["now", "Now"],
    ["custom", "Pick a day and time"],
    ["flexible", "Decide in chat"],
  ] as const;

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="postId" value={postId} />
      <div className="space-y-2">
        <label htmlFor="title" className="block text-sm font-medium">
          Title
        </label>
        <input id="title" name="title" required minLength={3} maxLength={LIMITS.title} defaultValue={title} className={field} />
      </div>

      {mode === "offline" && (
        <div className="space-y-2">
          <label htmlFor="areaId" className="block text-sm font-medium">
            Area <span className="font-normal text-muted">(optional)</span>
          </label>
          <select id="areaId" name="areaId" defaultValue={areaId ?? ""} className={field}>
            <option value="">No area</option>
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">When</legend>
        <div className="flex flex-wrap gap-2">
          {times.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="when"
                value={value}
                checked={when === value}
                onChange={() => setWhen(value)}
                className="peer sr-only"
              />
              <span className={pill}>{label}</span>
            </label>
          ))}
        </div>
        {when === "custom" && (
          <>
            <input type="datetime-local" name="custom" required min={minLocal} className={field} aria-label="Day and time" />
            <p className="text-sm text-muted">{zone} time. Others see it in their own time.</p>
          </>
        )}
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="maxPeople" className="block text-sm font-medium">
          Max people <span className="font-normal text-muted">(optional, including you)</span>
        </label>
        <input
          id="maxPeople"
          name="maxPeople"
          type="number"
          inputMode="numeric"
          min={Math.max(2, joined + 1)}
          max={20}
          defaultValue={maxPeople ?? ""}
          className={field}
        />
        <p className="text-sm text-muted">
          Leave it empty for no limit.
          {waiting > 0 && ` ${waiting === 1 ? "1 person is" : `${waiting} people are`} on the waiting list. If you add room, they get in first.`}
        </p>
      </div>

      <label className="flex min-h-11 items-start gap-3">
        <input type="checkbox" name="needsApproval" defaultChecked={needsApproval} className="mt-1 size-5 shrink-0 accent-accent" />
        <span>
          <span className="block font-medium">Let me approve each person</span>
          <span className="block text-sm text-muted">
            People ask to join, and get into the chat only after you accept them. If you turn this off, anyone waiting for an answer can join straight away.
          </span>
        </span>
      </label>

      {joined > 0 && (
        <p className="rounded-card bg-accent-soft p-3 text-sm">
          {joined === 1 ? "The person who joined" : `The ${joined} people who joined`} will get a notification about the change.
        </p>
      )}
      <FormError message={state.error} />
      <SubmitButton pendingText="Saving…">Save changes</SubmitButton>
      <Link href={`/p/${postId}`} className="block min-h-11 text-center leading-[2.75rem] text-muted underline">
        Cancel
      </Link>
    </form>
  );
}
