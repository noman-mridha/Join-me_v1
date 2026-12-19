"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AREA_COOKIE, DEFAULT_DURATION_HOURS, FLEXIBLE_OPEN_DAYS } from "@/lib/constants";
import { getMe } from "@/lib/me";
import { parseLocal } from "@/lib/time";
import { firstError, postSchema } from "@/lib/validation";
import type { FormState } from "@/lib/actions/profile";

/** Database errors raised by our own functions are already plain sentences. */
function friendly(error: { code?: string; message: string }, fallback: string) {
  return error.code === "P0001" ? error.message : fallback;
}

/** Start and end of a new plan, or a message to show if the time can't work. */
function planWindow(when: string, custom: string | undefined, tz: string): { start: Date; end: Date } | string {
  const now = new Date();
  const hours = (h: number, from: Date) => new Date(from.getTime() + h * 60 * 60 * 1000);
  if (when === "now") return { start: now, end: hours(DEFAULT_DURATION_HOURS, now) };
  if (when === "flexible") return { start: now, end: hours(FLEXIBLE_OPEN_DAYS * 24, now) };
  const d = custom ? parseLocal(custom, tz) : null;
  if (!d) return "Please pick a day and time.";
  if (d.getTime() < now.getTime() - 10 * 60 * 1000) return "That time has passed. Pick a later one.";
  return { start: d, end: hours(DEFAULT_DURATION_HOURS, d) };
}

export async function createPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const p = parsed.data;

  const { supabase, userId, timeZone } = await getMe();
  const window = planWindow(p.when, p.custom, timeZone);
  if (typeof window === "string") return { error: window };
  const { start, end } = window;

  const { error } = await supabase.from("posts").insert({
    host_id: userId,
    category_id: p.categoryId,
    title: p.title,
    mode: p.mode,
    area_id: p.mode === "offline" ? (p.areaId ?? null) : null,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    time_kind: p.when === "custom" ? "fixed" : p.when,
    max_people: p.maxPeople ?? null,
    game_name: p.mode === "online" ? (p.gameName ?? null) : null,
  });
  if (error) return { error: friendly(error, "We couldn't post your plan. Please try again.") };

  revalidatePath("/");
  redirect("/");
}

export type JoinState = { error?: string };

export async function joinPost(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const postId = String(formData.get("postId") ?? "");
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc("join_post", { p_post_id: postId });
  if (error || !data) return { error: error ? friendly(error, "Couldn't join. Please try again.") : "Couldn't join." };
  revalidatePath("/");
  redirect(`/chats/${data}`);
}

export async function markMeetup(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const happened = formData.get("happened") === "yes";
  const { supabase } = await getMe();
  await supabase.rpc("mark_meetup", { p_post_id: postId, p_happened: happened });
  revalidatePath("/");
}

export async function setFeedArea(formData: FormData) {
  const areaId = Number(formData.get("areaId"));
  const jar = await cookies();
  // "Anywhere" is saved too, so it wins over the area on your profile.
  const value = Number.isInteger(areaId) && areaId > 0 ? String(areaId) : "any";
  jar.set(AREA_COOKIE, value, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  revalidatePath("/");
}

/** Leave a plan you joined. The host is told. */
export async function leavePost(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const back = String(formData.get("back") ?? "");
  const { supabase } = await getMe();
  await supabase.rpc("leave_post", { p_post_id: postId });
  revalidatePath("/");
  redirect(/^\/(p|chats)\/[0-9a-f-]{36}$/i.test(back) ? back : `/p/${postId}`);
}

/** Cancel your own plan. Everyone who joined is told, with your note if you add one. */
export async function cancelPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const postId = String(formData.get("postId") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (note.length > 200) return { error: "Keep the note under 200 characters." };
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("cancel_post", { p_post_id: postId, p_note: note || undefined });
  if (error) return { error: friendly(error, "We couldn't cancel the plan. Please try again.") };
  revalidatePath("/");
  redirect(`/p/${postId}`);
}
