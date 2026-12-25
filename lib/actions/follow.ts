"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMe } from "@/lib/me";

const input = z.object({ categoryId: z.coerce.number().int().positive(), slug: z.string().regex(/^[a-z0-9-]+$/) });

/** Hear about new plans in this activity, as notices inside the app. */
export async function followActivity(formData: FormData) {
  const parsed = input.safeParse({ categoryId: formData.get("categoryId"), slug: formData.get("slug") });
  if (!parsed.success) return;
  const { supabase, userId } = await getMe();
  await supabase.from("activity_follows").upsert({ user_id: userId, category_id: parsed.data.categoryId });
  revalidatePath(`/a/${parsed.data.slug}`);
}

export async function unfollowActivity(formData: FormData) {
  const parsed = input.safeParse({ categoryId: formData.get("categoryId"), slug: formData.get("slug") });
  if (!parsed.success) return;
  const { supabase, userId } = await getMe();
  await supabase.from("activity_follows").delete().eq("user_id", userId).eq("category_id", parsed.data.categoryId);
  revalidatePath(`/a/${parsed.data.slug}`);
}
