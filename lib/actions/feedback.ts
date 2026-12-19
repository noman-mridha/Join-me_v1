"use server";

import { getMe } from "@/lib/me";
import { z } from "zod";

export type FeedbackState = { error?: string; sent?: boolean };

const feedbackSchema = z.object({
  body: z.string().trim().min(3, "Please write a few words.").max(1000, "Please keep it under 1000 characters."),
});

/** Saves a short note for the Join Me team. Only the team can read it. */
export async function sendFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const parsed = feedbackSchema.safeParse({ body: formData.get("body") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please try again." };
  const { supabase } = await getMe();
  const { error } = await supabase.from("feedback").insert({ body: parsed.data.body, page: "/me" });
  if (error) return { error: error.code === "P0001" ? error.message : "We couldn't send that. Please try again." };
  return { sent: true };
}
