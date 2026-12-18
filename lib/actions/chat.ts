"use server";

import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/me";
import { firstError, messageSchema } from "@/lib/validation";

export type ChatMessage = { id: number; sender_id: string; body: string; created_at: string };
export type SendResult = { error?: string; message?: ChatMessage };

export async function sendMessage(conversationId: string, body: string): Promise<SendResult> {
  const parsed = messageSchema.safeParse({ conversationId, body });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { supabase, userId } = await getMe();
  const { data, error } = await supabase
    .from("messages")
    .insert({ conversation_id: parsed.data.conversationId, sender_id: userId, body: parsed.data.body })
    .select("id, sender_id, body, created_at")
    .single();
  if (error || !data) return { error: "Your message didn't send. You may not be able to message in this chat." };
  return { message: data };
}

/** Clears the unread dot for this chat. */
export async function markChatRead(conversationId: string): Promise<void> {
  const { supabase, userId } = await getMe();
  await supabase
    .from("conversation_members")
    .update({ last_read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .eq("user_id", userId);
}

export async function confirmPlan(formData: FormData): Promise<void> {
  const postId = String(formData.get("postId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const conversationId = String(formData.get("conversationId") ?? "");
  const { supabase } = await getMe();
  await supabase.rpc("confirm_join", { p_post_id: postId, p_user_id: userId });
  revalidatePath(`/chats/${conversationId}`);
}
