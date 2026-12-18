import { z } from "zod";
import { LIMITS } from "@/lib/constants";

export const emailSchema = z.object({
  email: z.email("Please enter a valid email address.").trim().toLowerCase(),
});

export const codeSchema = emailSchema.extend({
  // Supabase sends 6 digits by default; allow up to 8 in case the project setting differs.
  code: z.string().trim().regex(/^\d{6,8}$/, "Enter the code from the email."),
});

export const onboardingSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Please enter your first name.")
    .max(LIMITS.firstName, "First name is too long.")
    .regex(/^\S+$/, "Just your first name, please (no spaces)."),
  areaId: z.coerce.number().int().positive("Please pick your area."),
  interests: z.array(z.coerce.number().int().positive()).min(1, "Pick at least one interest."),
  adult: z.literal("on", { error: "You need to be 18 or older to use Join Me." }),
  pledge: z.literal("on", { error: "Please agree to the safety pledge." }),
});

/** First error message from a failed zod parse, as a plain sentence. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Something went wrong. Please try again.";
}
