/** Anonymous lines built only from real meetups in the last 7 days. No names, ever. */
export function SocialProofStrip({ lines }: { lines: string[] }) {
  if (lines.length === 0) {
    return (
      <p className="rounded-card bg-accent-soft px-4 py-2.5 text-sm">Be the first to meet someone this week 👋</p>
    );
  }
  if (lines.length === 1) {
    return <p className="rounded-card bg-accent-soft px-4 py-2.5 text-sm">{lines[0]}</p>;
  }
  const text = lines.join("  ·  ");
  return (
    <div className="overflow-hidden rounded-card bg-accent-soft py-2.5 text-sm">
      {/* Screen readers get the lines once, without the moving copy. */}
      <p className="sr-only">{lines.join(". ")}</p>
      <div aria-hidden className="flex w-max animate-[marquee_30s_linear_infinite] gap-8 whitespace-nowrap motion-reduce:animate-none">
        <span className="pl-4">{text}</span>
        <span>{text}</span>
      </div>
    </div>
  );
}
