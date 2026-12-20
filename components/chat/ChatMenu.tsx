"use client";

import Link from "next/link";
import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { BlockForm } from "@/components/safety/BlockForm";
import { ReportForm, type Member } from "@/components/safety/ReportForm";

type View = { kind: "menu" } | { kind: "report"; member: Member } | { kind: "block"; member: Member };

/** Three-dots menu: View profile, Report, Block, for each other person in the chat. */
export function ChatMenu({ members, conversationId }: { members: Member[]; conversationId: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ kind: "menu" });
  const close = () => {
    setOpen(false);
    setView({ kind: "menu" });
  };
  const row = "flex min-h-12 w-full items-center rounded-card px-3 text-left hover:bg-bg";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Chat options"
        className="-mr-2 flex size-11 items-center justify-center rounded-full text-xl"
      >
        ⋯
      </button>
      <Sheet
        open={open}
        onClose={close}
        title={view.kind === "report" ? "Report" : view.kind === "block" ? `Block ${view.member.first_name}?` : "Chat options"}
      >
        {view.kind === "menu" && (
          <div className="space-y-4">
            {members.map((m) => (
              <div key={m.id} className="space-y-1">
                {members.length > 1 && <p className="px-3 text-sm font-medium text-muted">{m.first_name}</p>}
                <Link href={`/u/${m.id}`} className={row}>
                  View {m.first_name}&apos;s profile
                </Link>
                <button type="button" onClick={() => setView({ kind: "report", member: m })} className={row}>
                  Report {m.first_name}
                </button>
                <button type="button" onClick={() => setView({ kind: "block", member: m })} className={`${row} text-red-700 dark:text-red-300`}>
                  Block {m.first_name}
                </button>
              </div>
            ))}
          </div>
        )}
        {view.kind === "report" && <ReportForm member={view.member} conversationId={conversationId} onDone={close} />}
        {view.kind === "block" && (
          <BlockForm member={view.member} next="/chats" onCancel={() => setView({ kind: "menu" })} />
        )}
      </Sheet>
    </>
  );
}
