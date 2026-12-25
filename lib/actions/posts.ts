"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AREA_COOKIE, DEFAULT_DURATION_HOURS, FLEXIBLE_OPEN_DAYS } from "@/lib/constants";
import { getMe } from "@/lib/me";
import { parseLocal } from "@/lib/time";
import { editPostSchema, firstError, postSchema } from "@/lib/validation";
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
    needs_approval: p.needsApproval,
  });
  if (error) return { error: friendly(error, "We couldn't post your plan. Please try again.") };

  revalidatePath("/");
  redirect("/");
}

export type JoinState = { error?: string; requested?: boolean };

export async function joinPost(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const postId = String(formData.get("postId") ?? "");
  const { supabase } = await getMe();
  const { data, error } = await supabase.rpc("join_post", { p_post_id: postId });
  if (error) return { error: friendly(error, "Couldn't join. Please try again.") };
  // The host approves people first: the request is waiting.
  if (!data) {
    revalidatePath(`/p/${postId}`);
    return { requested: true };
  }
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

/** Change your plan's title, time, area, size or whether you approve people. Everyone who joined is told of changes. */
export async function updatePost(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = editPostSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const p = parsed.data;
  const { supabase, userId, timeZone } = await getMe();
  const { data: post } = await supabase
    .from("posts")
    .select("host_id, starts_at, ends_at, time_kind")
    .eq("id", p.postId)
    .maybeSingle();
  if (!post || post.host_id !== userId) return { error: "Only the host can change this plan." };

  let start = post.starts_at;
  let end = post.ends_at;
  let kind = post.time_kind;
  if (p.when !== "keep") {
    const window = planWindow(p.when, p.custom, timeZone);
    if (typeof window === "string") return { error: window };
    start = window.start.toISOString();
    end = window.end.toISOString();
    kind = p.when === "custom" ? "fixed" : p.when;
  }

  const { error } = await supabase.rpc("update_post", {
    p_post_id: p.postId,
    p_title: p.title,
    p_area_id: p.areaId ?? null,
    p_starts_at: start,
    p_ends_at: end,
    p_time_kind: kind,
  });
  if (error) return { error: friendly(error, "We couldn't save your changes. Please try again.") };
  const { error: approvalError } = await supabase.rpc("set_post_approval", {
    p_post_id: p.postId,
    p_on: formData.get("needsApproval") === "on",
  });
  if (approvalError) return { error: friendly(approvalError, "We couldn't save your changes. Please try again.") };
  const { error: sizeError } = await supabase.rpc("set_post_size", { p_post_id: p.postId, p_max: p.maxPeople ?? null });
  if (sizeError) return { error: friendly(sizeError, "We couldn't save your changes. Please try again.") };
  revalidatePath("/");
  redirect(`/p/${p.postId}`);
}

/** The host accepts or declines someone who asked to join. */
export async function answerJoinRequest(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const accept = formData.get("answer") === "accept";
  const { supabase } = await getMe();
  await supabase.rpc("answer_join_request", { p_post_id: postId, p_user_id: userId, p_accept: accept });
  revalidatePath(`/p/${postId}`);
}

/** Say you met someone at a plan that has happened. Shows on their profile as "Met by". */
export async function confirmMet(postId: string, userId: string): Promise<boolean> {
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("confirm_meetup", { p_post_id: postId, p_user_id: userId });
  revalidatePath(`/p/${postId}`);
  return !error;
}

export async function confirmMetForm(formData: FormData) {
  await confirmMet(String(formData.get("postId") ?? ""), String(formData.get("userId") ?? ""));
}

/** Say privately that you'd like to meet someone again. Both are told only if both say yes. */
export async function sayMeetAgain(postId: string, userId: string): Promise<boolean> {
  const { supabase } = await getMe();
  const { data } = await supabase.rpc("say_meet_again", { p_post_id: postId, p_user_id: userId });
  revalidatePath(`/p/${postId}`);
  return data === true;
}

export async function sayMeetAgainForm(formData: FormData) {
  await sayMeetAgain(String(formData.get("postId") ?? ""), String(formData.get("userId") ?? ""));
}

/** The host removes someone from the plan. */
export async function removeJoiner(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const { supabase } = await getMe();
  await supabase.rpc("remove_joiner", { p_post_id: postId, p_user_id: userId });
  revalidatePath(`/p/${postId}`);
}

/** Take back your own request to join. */
export type WaitlistState = { error?: string };

export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const postId = String(formData.get("postId") ?? "");
  const { supabase } = await getMe();
  const { error } = await supabase.rpc("join_waitlist", { p_post_id: postId });
  if (error) return { error: friendly(error, "Couldn't add you to the waiting list. Please try again.") };
  revalidatePath(`/p/${postId}`);
  return {};
}

export async function leaveWaitlist(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const { supabase } = await getMe();
  await supabase.rpc("leave_waitlist", { p_post_id: postId });
  revalidatePath(`/p/${postId}`);
}

export async function cancelJoinRequest(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const { supabase } = await getMe();
  await supabase.rpc("cancel_join_request", { p_post_id: postId });
  revalidatePath(`/p/${postId}`);
}
