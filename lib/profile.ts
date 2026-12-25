import { PROFILE_PROMPTS, type PromptKey } from "@/lib/constants";
import type { Json } from "@/types/database";

export type PromptAnswer = { q: PromptKey; a: string };

/** Reads the saved answers, keeping only well-formed ones with a known question. */
export function readPrompts(raw: Json | null | undefined): PromptAnswer[] {
  if (!Array.isArray(raw)) return [];
  const keys = new Set<string>(PROFILE_PROMPTS.map((p) => p.key));
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const q = item.q;
    const a = item.a;
    return typeof q === "string" && typeof a === "string" && keys.has(q) && a.trim() ? [{ q: q as PromptKey, a }] : [];
  });
}

export function promptLabel(key: PromptKey): string {
  return PROFILE_PROMPTS.find((p) => p.key === key)?.label ?? "";
}
