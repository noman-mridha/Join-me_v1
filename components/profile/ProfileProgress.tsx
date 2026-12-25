import { readPrompts } from "@/lib/profile";
import type { Json } from "@/types/database";

type Profile = {
  avatar_url: string | null;
  bio: string | null;
  prompts: Json;
  languages: string[];
  work: string | null;
  looking_for: string[];
};

/** How complete your profile is, with one short tip for the next thing to add. Hidden once it's all done. */
export function ProfileProgress({ profile, interests }: { profile: Profile; interests: number }) {
  const answers = readPrompts(profile.prompts).length;
  const items = [
    { done: Boolean(profile.avatar_url), tip: "Add a clear photo of your face. People feel safer meeting someone they can see." },
    { done: answers >= 1, tip: "Answer a question about yourself. It gives people something to talk about." },
    { done: Boolean(profile.bio), tip: "Write a line or two about yourself." },
    { done: profile.looking_for.length > 0, tip: "Say what you're here to find, so the right people find you." },
    { done: interests > 0, tip: "Pick the activities you like." },
    { done: profile.languages.length > 0, tip: "Add the languages you speak." },
    { done: Boolean(profile.work), tip: "Add one line about your work or study. No need to name the place." },
    { done: answers >= 3, tip: "Answer all 3 questions. Profiles that cover a few topics feel easier to trust." },
  ];
  const done = items.filter((i) => i.done).length;
  const next = items.find((i) => !i.done);
  if (!next) return null;
  return (
    <section aria-labelledby="progress" className="rounded-card border border-line bg-surface p-4">
      <h2 id="progress" className="font-semibold">
        Your profile is {done} of {items.length} done
      </h2>
      <div
        role="progressbar"
        aria-label="Profile progress"
        aria-valuemin={0}
        aria-valuemax={items.length}
        aria-valuenow={done}
        className="mt-2 h-2 overflow-hidden rounded-full bg-accent-soft"
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <p className="mt-2 text-sm">
        <span className="font-medium">Next: </span>
        {next.tip}
      </p>
      <p className="mt-1 text-xs text-muted">You can add these under Edit profile below.</p>
    </section>
  );
}
