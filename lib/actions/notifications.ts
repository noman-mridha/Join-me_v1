"use server";

import { getMe } from "@/lib/me";

export async function markAllNotificationsRead(): Promise<void> {
  const { supabase, userId } = await getMe();
  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);
}
