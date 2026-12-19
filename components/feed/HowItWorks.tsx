import Link from "next/link";

const STEPS = [
  "Pick something you'd like to do: a deep talk, tea, a walk or a game.",
  "Join someone's plan or post your own, for now or any time.",
  "Chat to agree the details, then meet up or play online.",
];

/** What a visitor sees first: how Join Me works, in three steps. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="rounded-card border border-accent/40 bg-accent-soft p-4">
      <h1 id="how-it-works" className="text-lg font-semibold">
        Find people to do things with 👋
      </h1>
      <ol className="mt-3 space-y-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex gap-3 text-sm">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink">
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-muted">Look around freely. To join, post or chat, log in with a quick email code.</p>
    </section>
  );
}

const PROMISES = [
  { icon: "🙂", text: "Others only see your first name and what you add to your profile." },
  { icon: "🚩", text: "You can report or block anyone, from any plan, profile or chat." },
  { icon: "📍", text: "Meet in public places. Once you join an in-person plan, you can tell someone where you're going with one tap, or call 999 from the plan." },
  { icon: "🔞", text: "Join Me is only for adults, 18 and over." },
];

/** Safety promises for visitors, shown under the plans. */
export function SafetyPromises() {
  return (
    <section aria-labelledby="safety" className="rounded-card border border-line bg-surface p-4">
      <h2 id="safety" className="font-semibold">
        Staying safe on Join Me
      </h2>
      <ul className="mt-3 space-y-2">
        {PROMISES.map((p) => (
          <li key={p.text} className="flex gap-3 text-sm">
            <span aria-hidden>{p.icon}</span>
            <span>{p.text}</span>
          </li>
        ))}
      </ul>
      <Link href="/rules" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-accent underline">
        Read the community rules
      </Link>
    </section>
  );
}
