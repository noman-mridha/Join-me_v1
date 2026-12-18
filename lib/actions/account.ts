"use server";

import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/me";
import { codeOnlySchema, emailSchema, firstError, phoneSchema } from "@/lib/validation";

export type VerifyKind = "email" | "phone";
export type VerifyState = { step: "start" | "code" | "done"; target: string; error?: string };

/** Adds an email or phone number to the account and sends a 6-digit code to check it's theirs. */
export async function startVerify(kind: VerifyKind, _prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const { supabase } = await getMe();
  if (kind === "email") {
    const parsed = emailSchema.safeParse({ email: formData.get("value") });
    if (!parsed.success) return { step: "start", target: "", error: firstError(parsed.error) };
    const { error } = await supabase.auth.updateUser({ email: parsed.data.email });
    if (error) return { step: "start", target: "", error: "We couldn't send the code. That email may already be in use." };
    return { step: "code", target: parsed.data.email };
  }
  const parsed = phoneSchema.safeParse({ phone: formData.get("value") });
  if (!parsed.success) return { step: "start", target: "", error: firstError(parsed.error) };
  const { error } = await supabase.auth.updateUser({ phone: parsed.data.phone });
  if (error) return { step: "start", target: "", error: "We couldn't send the code. That number may already be in use." };
  return { step: "code", target: parsed.data.phone };
}

export async function confirmVerify(kind: VerifyKind, _prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const target = String(formData.get("target") ?? "");
  const prev: VerifyState = { step: "code", target };
  const parsed = codeOnlySchema.safeParse({ code: formData.get("code") });
  if (!parsed.success) return { ...prev, error: firstError(parsed.error) };
  const { supabase } = await getMe();
  const { error } =
    kind === "email"
      ? await supabase.auth.verifyOtp({ email: prev.target, token: parsed.data.code, type: "email_change" })
      : await supabase.auth.verifyOtp({ phone: prev.target, token: parsed.data.code, type: "phone_change" });
  if (error) return { ...prev, error: "That code didn't work. Check it or ask for a new one." };
  revalidatePath("/me");
  return { step: "done", target: prev.target };
}
