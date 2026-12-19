"use client";

/**
 * Opens WhatsApp or the phone's text messages with the plan's details ready to send,
 * so a friend or family member knows where you are going. Nothing is sent by Join Me.
 */
export function TellSomeone({ text, path }: { text: string; path?: string | null }) {
  function message() {
    const link = path ? ` Plan link: ${new URL(path, window.location.origin).toString()}` : "";
    return `${text}${link}`;
  }
  const open = (kind: "whatsapp" | "sms") => {
    const body = encodeURIComponent(message());
    window.location.href = kind === "whatsapp" ? `https://wa.me/?text=${body}` : `sms:?&body=${body}`;
  };
  const btn = "flex min-h-11 flex-1 items-center justify-center gap-1 rounded-card border border-line bg-surface px-3 text-sm font-medium";

  return (
    <section aria-label="Tell someone" className="rounded-card border border-line bg-surface p-3">
      <p className="text-sm">
        <span className="font-medium">Tell someone you trust</span>
        <span className="text-muted"> where you are going and with whom.</span>
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => open("whatsapp")} className={btn}>
          WhatsApp
        </button>
        <button type="button" onClick={() => open("sms")} className={btn}>
          Text message
        </button>
      </div>
    </section>
  );
}
