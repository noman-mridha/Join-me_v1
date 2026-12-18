"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AREA_COOKIE, DEFAULT_DURATION_HOURS } from "@/lib/constants";
import { getMe } from "@/lib/me";
import { dhakaAt, parseDhakaLocal } from "@/lib/time";
import { firstError, postSchema } from "@/lib/validation";
import type { FormState } from "@/lib/actions/profile";

/** Database errors raised by our own functions are already plain sentences. */
function friendly(error: { code?: string; message: string }, fallback: string) {
  return error.code === "P0001" ? error.message : fallback;
}

function startTime(when: string, custom: string | undefined): Date | string {
  const now = new Date();
  if (when === "in1h") return new Date(now.getTime() + 60 * 60 * 1000);
  if (when === "tonight") {
    const t = dhakaAt(19);
    return t > now ? t : "7 PM has passed today. Pick another time.";
  }
  if (when === "tomorrow") return dhakaAt(18, 1);
  const d = custom ? parseDhakaLocal(custom) : null;
  return d ?? "Please pick a day and time.";
}

export async function createPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const p = parsed.data;

  const start = startTime(p.when, p.custom);
  if (typeof start === "string") return { error: start };
  const end = new Date(start.getTime() + DEFAULT_DURATION_HOURS * 60 * 60 * 1000);

  const { supabase, userId } = await getMe();
  const { error } = await supabase.from("posts").insert({
    host_id: userId,
    category_id: p.categoryId,
    title: p.title,
    mode: p.mode,
    area_id: p.mode === "offline" ? p.areaId : null,
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
    max_people: p.maxPeople ?? null,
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
  if (!Number.isInteger(areaId) || areaId <= 0) return;
  (await cookies()).set(AREA_COOKIE, String(areaId), { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  revalidatePath("/");
}
