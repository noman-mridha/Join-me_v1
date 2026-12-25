"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { TERMS_VERSION } from "@/lib/constants";
import { isTimeZone } from "@/lib/time";
import { getMe, safeNext } from "@/lib/me";
import { createClient } from "@/lib/supabase/server";
import { firstError, onboardingSchema, profileSchema } from "@/lib/validation";

export type FormState = { error?: string };

export async function completeOnboarding(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = onboardingSchema.safeParse({
    firstName: formData.get("firstName"),
    interests: formData.getAll("interests"),
    adult: formData.get("adult"),
    agree: formData.get("agree"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { firstName, interests } = parsed.data;
  // Optional extras, so a new profile isn't empty when a host first sees it.
  const extras = profileSchema.pick({ prompts: true, lookingFor: true }).safeParse({
    prompts: [{ q: formData.get("promptQ0") ?? "", a: formData.get("promptA0") ?? "" }].filter((p) => String(p.a).trim() !== ""),
    lookingFor: formData.getAll("lookingFor"),
  });
  if (!extras.success) return { error: firstError(extras.error) };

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
    .update({
      first_name: firstName,
      onboarded_at: new Date().toISOString(),
      time_zone: isTimeZone(formData.get("timeZone")) ? String(formData.get("timeZone")) : null,
      terms_accepted_at: new Date().toISOString(),
      terms_version: TERMS_VERSION,
      prompts: extras.data.prompts,
      looking_for: extras.data.lookingFor,
    })
    .eq("id", userId);
  if (error) return { error: "We couldn't save your profile. Please try again." };

  redirect(safeNext(formData.get("next")));
}

export async function updateProfile(_prev: FormState & { saved?: boolean }, formData: FormData): Promise<FormState & { saved?: boolean }> {
  const parsed = profileSchema.safeParse({
    firstName: formData.get("firstName"),
    areaId: formData.get("areaId"),
    bio: formData.get("bio") ?? "",
    interests: formData.getAll("interests"),
    hobbies: formData.get("hobbies") ?? "",
    prompts: [0, 1, 2].map((i) => ({ q: formData.get(`promptQ${i}`) ?? "", a: formData.get(`promptA${i}`) ?? "" }))
      .filter((p) => p.q !== "" || String(p.a).trim() !== ""),
    languages: formData.getAll("languages"),
    work: formData.get("work") ?? "",
    lookingFor: formData.getAll("lookingFor"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { firstName, areaId, bio, interests, hobbies, prompts, languages, work, lookingFor } = parsed.data;
  const tz = formData.get("timeZone");
  if (tz && !isTimeZone(tz)) return { error: "Pick a time zone from the list." };
  const { supabase, userId } = await getMe();

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: firstName,
      area_id: areaId ?? null,
      bio: bio || null,
      hobbies,
      time_zone: tz ? String(tz) : null,
      prompts,
      languages,
      work: work || null,
      looking_for: lookingFor,
    })
    .eq("id", userId);
  if (error) return { error: "We couldn't save your profile. Please try again." };

  await supabase.from("profile_interests").delete().eq("profile_id", userId);
  const { error: interestError } = await supabase
    .from("profile_interests")
    .insert(interests.map((category_id) => ({ profile_id: userId, category_id })));
  if (interestError) return { error: "We couldn't save your interests. Please try again." };

  revalidatePath("/me");
  return { saved: true };
}

const AVATAR_PATH = (userId: string) => `${userId}/avatar.jpg`;

/** The browser already resized the photo to 512px JPEG. Stored at avatars/{user_id}/avatar.jpg. */
export async function uploadAvatar(_prev: FormState, formData: FormData): Promise<FormState> {
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) return { error: "Pick a photo first." };
  if (file.type !== "image/jpeg" || file.size > 1024 * 1024) return { error: "That photo is too big. Try another one." };
  const { supabase, userId } = await getMe();
  const path = AVATAR_PATH(userId);
  const { error } = await supabase.storage
    .from("avatars")
    .upload(path, file, { upsert: true, contentType: "image/jpeg", cacheControl: "3600" });
  if (error) return { error: "We couldn't upload your photo. Please try again." };
  const { data } = supabase.storage.from("avatars").getPublicUrl(path);
  const { error: saveError } = await supabase
    .from("profiles")
    .update({ avatar_url: `${data.publicUrl}?v=${Date.now()}` })
    .eq("id", userId);
  if (saveError) return { error: "We couldn't save your photo. Please try again." };
  revalidatePath("/me");
  return {};
}

/** Removes the photo file first (the database function can't), then the account and everything in it. */
export async function deleteAccount(): Promise<FormState> {
  const { supabase, userId } = await getMe();
  await supabase.storage.from("avatars").remove([AVATAR_PATH(userId)]);
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "We couldn't delete your account. Please try again." };
  await supabase.auth.signOut();
  redirect("/login");
}
