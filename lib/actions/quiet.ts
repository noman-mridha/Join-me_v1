"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { FREE_FOR } from "@/lib/constants";
import { friendly } from "@/lib/errors";
import { getMe } from "@/lib/me";

export type QuietState = { error?: string; status?: string; matchId?: string };

export async function quietTap(_prev: QuietState, formData: FormData): Promise<QuietState> {
  const categoryId = Number(formData.get("categoryId"));
  if (!Number.isInteger(categoryId) || categoryId <= 0) return { error: "Pick something to do." };
  const freeFor = String(formData.get("freeFor") ?? "");
  if (!FREE_FOR.some((f) => f.value === freeFor)) return { error: "Pick how long you are free." };
  const { supabase, timeZone } = await getMe();
  const { data, error } = await supabase.rpc("quiet_tap", {
    p_category_id: categoryId,
    p_free_for: freeFor,
    p_time_zone: timeZone,
  });
  if (error) return { error: friendly(error, "That didn't work. Please try again.") };
  const result = (data ?? {}) as { status?: string; match_id?: string };
  revalidatePath("/quiet");
  if (result.status === "matched" && result.match_id) redirect(`/quiet/match/${result.match_id}`);
  return { status: result.status };
}

export async function withdrawTap(formData: FormData): Promise<void> {
  const tapId = String(formData.get("tapId") ?? "");
  const { supabase } = await getMe();
  await supabase.rpc("withdraw_quiet_tap", { p_tap_id: tapId });
  revalidatePath("/quiet");
}

export async function respondMatch(formData: FormData): Promise<void> {
  const matchId = String(formData.get("matchId") ?? "");
  const yes = formData.get("answer") === "yes";
  const { supabase } = await getMe();
  const { data } = await supabase.rpc("respond_quiet_match", { p_match_id: matchId, p_yes: yes });
  const result = (data ?? {}) as { status?: string; conversation_id?: string };
  revalidatePath(`/quiet/match/${matchId}`);
  revalidatePath("/quiet");
  if (result.status === "confirmed" && result.conversation_id) redirect(`/chats/${result.conversation_id}`);
  redirect(`/quiet/match/${matchId}`);
}
