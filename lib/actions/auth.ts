"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { codeSchema, emailSchema, firstError } from "@/lib/validation";

export type LoginState = { step: "email" | "code"; email: string; error?: string };

export async function sendCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { step: "email", email: "", error: firstError(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: true },
  });
  if (error) {
    return {
      step: "email",
      email: parsed.data.email,
      error: "We couldn't send the code. Please wait a minute and try again.",
    };
  }
  return { step: "code", email: parsed.data.email };
}

export async function verifyCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = codeSchema.safeParse({ email: formData.get("email"), code: formData.get("code") });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { step: "code", email, error: firstError(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "email",
  });
  if (error || !data.user) return { step: "code", email, error: "That code didn't work. Check it or ask for a new one." };
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", data.user.id)
    .maybeSingle();
  redirect(profile?.onboarded_at ? "/" : "/onboarding");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
