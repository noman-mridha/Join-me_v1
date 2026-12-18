"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstError, onboardingSchema } from "@/lib/validation";

export type FormState = { error?: string };

export async function completeOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse({
    firstName: formData.get("firstName"),
    areaId: formData.get("areaId"),
    interests: formData.getAll("interests"),
    adult: formData.get("adult"),
    pledge: formData.get("pledge"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { firstName, areaId, interests } = parsed.data;

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  // Interests first, so a half-finished save never marks the profile as done.
  await supabase.from("profile_interests").delete().eq("profile_id", userId);
  const { error: interestError } = await supabase
    .from("profile_interests")
    .insert(interests.map((category_id) => ({ profile_id: userId, category_id })));
  if (interestError) return { error: "We couldn't save your interests. Please try again." };

  const { error } = await supabase
    .from("profiles")
    .update({ first_name: firstName, area_id: areaId, onboarded_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) return { error: "We couldn't save your profile. Please try again." };

  redirect("/");
}
