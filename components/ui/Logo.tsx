/** The Join Me mark: two overlapping circles, two people meeting. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg aria-hidden focusable="false" width={size * 1.4} height={size} viewBox="0 0 28 20">
      <circle cx="10" cy="10" r="8" fill="#2e64d9" />
      <circle cx="18" cy="10" r="8" fill="#2e64d9" fillOpacity="0.45" />
    </svg>
  );
}

/** Mark and name together, as used in every header. */
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={20} />
      <span>
        Join <span className="text-accent">Me</span>
      </span>
    </span>
  );
}
