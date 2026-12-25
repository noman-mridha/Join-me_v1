"use server";

import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/me";

const STATUSES = ["open", "reviewed", "actioned"] as const;

/** Mark a report as looked at, acted on, or open again. Only admins get past the database check. */
export async function setReportStatus(formData: FormData) {
  const id = Number(formData.get("id"));
  const status = String(formData.get("status") ?? "");
  if (!Number.isInteger(id) || !STATUSES.includes(status as (typeof STATUSES)[number])) return;
  const { supabase } = await getMe();
  await supabase.rpc("admin_set_report_status", { p_id: id, p_status: status as (typeof STATUSES)[number] });
  revalidatePath("/admin");
}

/** Ban or unban an account. Only admins get past the database check. */
export async function setBan(formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const ban = formData.get("ban") === "yes";
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return;
  const { supabase } = await getMe();
  await supabase.rpc("admin_set_ban", { p_user_id: userId, p_ban: ban });
  revalidatePath("/admin");
}
