"use client";

import { useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { BlockForm } from "@/components/safety/BlockForm";
import { ReportForm, type Member } from "@/components/safety/ReportForm";

type View = "menu" | "report" | "block";

/** Three-dots button with Report and Block, for a plan card or a profile. */
export function SafetyMenu({
  member,
  postId,
  label,
  next = "/",
}: {
  member: Member;
  postId?: string;
  label: string;
  next?: "/chats" | "/";
}) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("menu");
  const close = () => {
    setOpen(false);
    setView("menu");
  };
  const row = "flex min-h-12 w-full items-center rounded-card px-3 text-left hover:bg-bg";
  const name = member.first_name ?? "this person";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center rounded-full text-xl text-muted"
      >
        ⋯
      </button>
      <Sheet
        open={open}
        onClose={close}
        title={view === "report" ? "Report" : view === "block" ? `Block ${name}?` : "Options"}
      >
        {view === "menu" && (
          <div className="space-y-1">
            <button type="button" onClick={() => setView("report")} className={row}>
              {postId ? "Report this plan" : `Report ${name}`}
            </button>
            <button type="button" onClick={() => setView("block")} className={`${row} text-red-700 dark:text-red-300`}>
              Block {name}
            </button>
          </div>
        )}
        {view === "report" && <ReportForm member={member} postId={postId} onDone={close} />}
        {view === "block" && <BlockForm member={member} next={next} onCancel={() => setView("menu")} />}
      </Sheet>
    </>
  );
}
