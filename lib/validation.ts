import { z } from "zod";
import { LIMITS, LOOKING_FOR, MAX_PROMPTS, PROFILE_LANGUAGES, PROFILE_PROMPTS, PROMPT_ANSWER_MAX, WORK_MAX } from "@/lib/constants";

export const emailSchema = z.object({
  email: z.email("Please enter a valid email address.").trim().toLowerCase(),
});

export const codeOnlySchema = z.object({
  // Supabase sends 6 digits by default; allow up to 8 in case the project setting differs.
  code: z.string().trim().regex(/^\d{6,8}$/, "Enter the 6-digit code we sent you."),
});

/** Bangladesh mobile numbers: 01712345678, +8801712345678 or 8801712345678 all become +8801712345678. */
export const phoneSchema = z.object({
  phone: z
    .string()
    .transform((s) => s.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^(?:\+?880|0)?1[3-9]\d{8}$/, "Enter a Bangladesh mobile number, like 01712 345678."))
    .transform((s) => "+880" + s.slice(-10)),
});

export const onboardingSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Please enter your first name.")
    .max(LIMITS.firstName, "First name is too long.")
    .regex(/^\S+$/, "Just your first name, please (no spaces)."),
  interests: z.array(z.coerce.number().int().positive()).min(1, "Pick at least one interest."),
  adult: z.literal("on", { error: "You need to be 18 or older to use Join Me." }),
  agree: z.literal("on", { error: "Please agree to the Terms, Privacy Policy and Community rules." }),
});

/** First error message from a failed zod parse, as a plain sentence. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Something went wrong. Please try again.";
}

const optionalNumber = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? undefined : v),
  z.coerce.number().int().optional(),
);

export const postSchema = z
  .object({
    categoryId: z.coerce.number({ error: "Pick a category." }).int().positive("Pick a category."),
    title: z
      .string()
      .trim()
      .min(3, "Give your plan a short title.")
      .max(LIMITS.title, `Keep the title under ${LIMITS.title} characters.`),
    mode: z.enum(["online", "offline"], { error: "Pick online or offline." }),
    areaId: optionalNumber,
    when: z.enum(["now", "custom", "flexible"], { error: "Pick when." }),
    custom: z.string().optional(),
    gameName: z.preprocess(
      (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
      z.string().trim().min(2, "Type the game's name, or leave it empty.").max(30, "Keep the game name under 30 characters.").optional(),
    ),
    needsApproval: z.preprocess((v) => v === "on", z.boolean()),
    maxPeople: optionalNumber.pipe(
      z.number().min(2, "Max people must be at least 2.").max(20, "Max people can be up to 20.").optional(),
    ),
  })
  .refine((p) => p.areaId === undefined || p.areaId > 0, { message: "Pick an area from the list." });

export const messageSchema = z.object({
  conversationId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Type a message first.")
    .max(LIMITS.message, `Messages can be up to ${LIMITS.message} characters.`),
});

export const reportSchema = z.object({
  reportedUserId: z.uuid(),
  conversationId: z.uuid().optional(),
  postId: z.uuid().optional(),
  messageId: z.coerce.number().int().positive().optional(),
  reason: z.enum(["harassment", "spam", "unsafe", "fake", "other"], { error: "Pick a reason." }),
  details: z.string().trim().max(500, "Keep the note under 500 characters.").optional(),
});

export const profileSchema = z.object({
  firstName: onboardingSchema.shape.firstName,
  areaId: optionalNumber,
  bio: z.string().trim().max(LIMITS.bio, `Keep your bio under ${LIMITS.bio} characters.`),
  interests: z.array(z.coerce.number().int().positive()).min(1, "Pick at least one interest."),
  hobbies: z
    .string()
    .transform((s) =>
      [...new Set(s.split(",").map((h) => h.trim().toLowerCase()).filter(Boolean))],
    )
    .pipe(
      z
        .array(z.string().max(24, "Keep each hobby short (24 characters)."))
        .max(10, "Up to 10 hobbies, please."),
    ),
  prompts: z
    .array(
      z.object({
        q: z.enum(PROFILE_PROMPTS.map((p) => p.key) as [string, ...string[]]),
        a: z.string().trim().max(PROMPT_ANSWER_MAX, `Keep each answer under ${PROMPT_ANSWER_MAX} characters.`),
      }),
    )
    .transform((list) => list.filter((p) => p.a.length > 0))
    .pipe(
      z
        .array(z.object({ q: z.string(), a: z.string() }))
        .max(MAX_PROMPTS, `Answer up to ${MAX_PROMPTS} questions.`)
        .refine((list) => new Set(list.map((p) => p.q)).size === list.length, "Pick a different question for each answer."),
    ),
  languages: z.array(z.enum(PROFILE_LANGUAGES)).max(PROFILE_LANGUAGES.length),
  work: z.string().trim().max(WORK_MAX, `Keep work or study under ${WORK_MAX} characters.`),
  lookingFor: z.array(z.enum(LOOKING_FOR.map((l) => l.value) as [string, ...string[]])).max(LOOKING_FOR.length),
});

export const editPostSchema = z.object({
  postId: z.uuid(),
  title: z
    .string()
    .trim()
    .min(3, "Give your plan a short title.")
    .max(LIMITS.title, `Keep the title under ${LIMITS.title} characters.`),
  areaId: optionalNumber,
  when: z.enum(["keep", "now", "custom", "flexible"], { error: "Pick when." }),
  custom: z.string().optional(),
  maxPeople: optionalNumber.pipe(
    z.number().int().min(2, "Max people must be at least 2.").max(20, "Max people can be up to 20.").optional(),
  ),
});
