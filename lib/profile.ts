import { LOOKING_FOR, PROFILE_PROMPTS, type PromptKey } from "@/lib/constants";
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

export type Likes = {
  interests: string[];
  hobbies: string[];
  languages: string[];
  lookingFor: string[];
};

/** What two people share, as short labels: activities, hobbies, what they're here for, languages. */
export function inCommon(them: Likes, me: Likes, lookingForLabel: (v: string) => string): string[] {
  const has = (list: string[]) => {
    const set = new Set(list);
    return (x: string) => set.has(x);
  };
  return [
    ...them.interests.filter(has(me.interests)),
    ...them.hobbies.filter(has(me.hobbies)),
    ...them.lookingFor.filter(has(me.lookingFor)).map(lookingForLabel),
    ...them.languages.filter(has(me.languages)).map((l) => `Speaks ${l}`),
  ];
}

export function lookingForLabel(value: string): string {
  const l = LOOKING_FOR.find((x) => x.value === value);
  return l ? `${l.emoji} ${l.label}` : value;
}

export type Starter = { label: string; text: string };

/** Ways to start a chat from someone's profile answers. */
export function chatStarters(name: string, answers: PromptAnswer[], max = 2): Starter[] {
  const clean = (a: string) => a.trim().replace(/[.!]+$/, "");
  const short = (a: string) => (a.length > 40 ? `${a.slice(0, 38).trimEnd()}…` : a);
  return answers.slice(0, max).map(({ q, a }) => {
    const answer = clean(a);
    switch (q) {
      case "ask_me":
        return { label: `Ask ${name} about ${short(answer)}`, text: `Hi ${name}! Your profile says to ask you about ${answer}. How did you get into it?` };
      case "learning":
        return { label: `Ask how learning ${short(answer)} is going`, text: `Hi ${name}! I saw you're learning ${answer}. How is it going?` };
      case "good_talk":
        return { label: `Talk about ${short(answer)}`, text: `Hi ${name}! You said a good talk for you is ${answer}. Shall we start there?` };
      default:
        return { label: `Ask about "${short(answer)}"`, text: `Hi ${name}! I liked your answer "${answer}". Tell me more?` };
    }
  });
}
