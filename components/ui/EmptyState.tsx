export function EmptyState({
  emoji,
  title,
  text,
}: {
  emoji: string;
  title: string;
  text: string;
}) {
  return (
    <div className="mt-10 rounded-card border border-line bg-surface p-6 text-center">
      <div aria-hidden className="text-4xl">
        {emoji}
      </div>
      <h1 className="mt-3 text-lg font-semibold">{title}</h1>
      <p className="mt-1 text-muted">{text}</p>
    </div>
  );
}
