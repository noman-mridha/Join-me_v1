"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getMe } from "@/lib/me";
import { firstError, reportSchema } from "@/lib/validation";

export type SafetyState = { error?: string; done?: boolean };

export async function reportUser(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const parsed = reportSchema.safeParse({
    reportedUserId: formData.get("reportedUserId"),
    conversationId: formData.get("conversationId") || undefined,
    postId: formData.get("postId") || undefined,
    messageId: formData.get("messageId") || undefined,
    reason: formData.get("reason"),
    details: formData.get("details") || undefined,
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { supabase, userId } = await getMe();
  if (parsed.data.reportedUserId === userId) return { error: "You can't report yourself." };
  // A reported message must be one you can see, written by the person you report.
  let messageId: number | null = null;
  let conversationId = parsed.data.conversationId ?? null;
  if (parsed.data.messageId) {
    const { data: msg } = await supabase
      .from("messages")
      .select("id, sender_id, conversation_id")
      .eq("id", parsed.data.messageId)
      .maybeSingle();
    if (!msg || msg.sender_id !== parsed.data.reportedUserId) return { error: "We couldn't find that message." };
    messageId = msg.id;
    conversationId = msg.conversation_id;
  }
  const { error } = await supabase.from("reports").insert({
    reporter_id: userId,
    reported_user_id: parsed.data.reportedUserId,
    message_id: messageId,
    conversation_id: conversationId,
    post_id: parsed.data.postId ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details ?? null,
  });
  if (error) return { error: "We couldn't send your report. Please try again." };
  return { done: true };
}

/** Block someone: their posts, profile and chats disappear for both of you. */
export async function blockUser(formData: FormData): Promise<void> {
  const blockedId = String(formData.get("userId") ?? "");
  const { supabase, userId } = await getMe();
  if (blockedId && blockedId !== userId) {
    await supabase.from("blocks").upsert(
      { blocker_id: userId, blocked_id: blockedId },
      { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true },
    );
  }
  revalidatePath("/", "layout");
  // Only these two places; never a free-form address.
  redirect(formData.get("next") === "/" ? "/" : "/chats");
}

export async function unblockUser(formData: FormData): Promise<void> {
  const blockedId = String(formData.get("userId") ?? "");
  const { supabase, userId } = await getMe();
  await supabase.from("blocks").delete().eq("blocker_id", userId).eq("blocked_id", blockedId);
  revalidatePath("/me");
}
