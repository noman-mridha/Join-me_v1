"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/me";
import { createClient } from "@/lib/supabase/server";
import { codeOnlySchema, emailSchema, firstError, phoneSchema } from "@/lib/validation";

export type LoginMethod = "phone" | "email";
export type LoginState = {
  step: "start" | "code" | "done";
  method: LoginMethod;
  target: string;
  error?: string;
  next?: string;
};

function methodOf(formData: FormData): LoginMethod {
  return formData.get("method") === "phone" ? "phone" : "email";
}

/** Step 1: send a 6-digit code by SMS or email. */
export async function sendCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const method = methodOf(formData);
  const supabase = await createClient();

  if (method === "phone") {
    const parsed = phoneSchema.safeParse({ phone: formData.get("phone") });
    if (!parsed.success) return { step: "start", method, target: "", error: firstError(parsed.error) };
    const { error } = await supabase.auth.signInWithOtp({ phone: parsed.data.phone });
    if (error) {
      const off = /provider|disabled|sms/i.test(error.message);
      return {
        step: "start",
        method,
        target: parsed.data.phone,
        error: off
          ? "Phone codes aren't switched on yet. Please use your email for now."
          : "We couldn't send the code. Please wait a minute and try again.",
      };
    }
    return { step: "code", method, target: parsed.data.phone };
  }

  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return { step: "start", method, target: "", error: firstError(parsed.error) };
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: true },
  });
  if (error) {
    return {
      step: "start",
      method,
      target: parsed.data.email,
      error: "We couldn't send the code. Please wait a minute and try again.",
    };
  }
  return { step: "code", method, target: parsed.data.email };
}

/** Step 2: check the code, then go to onboarding (new people) or back where they were. */
export async function verifyCode(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const method = methodOf(formData);
  const target = String(formData.get("target") ?? "");
  const parsed = codeOnlySchema.safeParse({ code: formData.get("code") });
  if (!parsed.success) return { step: "code", method, target, error: firstError(parsed.error) };

  const supabase = await createClient();
  const { data, error } =
    method === "phone"
      ? await supabase.auth.verifyOtp({ phone: target, token: parsed.data.code, type: "sms" })
      : await supabase.auth.verifyOtp({ email: target, token: parsed.data.code, type: "email" });
  if (error || !data.user) {
    return { step: "code", method, target, error: "That code didn't work. Check it or ask for a new one." };
  }
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", data.user.id)
    .maybeSingle();
  const back = safeNext(formData.get("next"));
  // New people fill in their profile first, then go back where they were.
  const next = profile?.onboarded_at ? back : back === "/" ? "/onboarding" : `/onboarding?next=${encodeURIComponent(back)}`;
  // In the pop-up the page moves on by itself, so it can close the sheet first.
  if (formData.get("inline") === "1") return { step: "done", method, target, next };
  redirect(next);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
