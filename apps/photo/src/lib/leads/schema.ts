// Lead form contract (ADR 0008 §2). Safe to import from client components: no server code here,
// so forms can show the same errors inline before submitting.
import type { Campaign, CoreLeadField } from "@oscarolg/db";
import { z } from "zod";
import { isPlausiblePhone } from "./phone";

export type LeadErrorCode = "required" | "invalid" | "invalid_date" | "too_long" | "invalid_phone";

/** Keyed by FormData field name; campaign answers as `answers.<fieldId>`. */
export type LeadFieldErrors = Partial<Record<string, LeadErrorCode[]>>;

export type LeadResult =
  | { ok: true; leadId: string | null; whatsappUrl: string; eventId: string }
  | { ok: false; fieldErrors: LeadFieldErrors; formError?: "rate_limited" | "server" };

/** The campaign parts validation needs. A full `Campaign` fits. */
export type LeadFormConfig = Pick<Campaign, "fields" | "required">;

export const LIMITS = { name: 120, venue: 200, message: 3000, answer: 1000, utm: 300 } as const;

/** Attribution fields the form copies from the landing URL into hidden inputs. */
export const UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid"] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: "too_long" })
    .optional()
    .transform((v) => (v ? v : undefined));

/** `YYYY-MM-DD` (a real calendar day) or `YYYY-MM`, years 2000–2100. */
export function parseWeddingDate(value: string): { date: string; precision: "day" | "month" } | null {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value);
  if (!m) return null;
  const [, y, mo, d] = m;
  const year = Number(y);
  const month = Number(mo);
  if (year < 2000 || year > 2100 || month < 1 || month > 12) return null;
  if (d === undefined) return { date: `${y}-${mo}-01`, precision: "month" };
  const day = Number(d);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return { date: value, precision: "day" };
}

const baseSchema = z.object({
  source: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{1,80}$/, { message: "invalid" }),
  locale: z.enum(["es", "en"], { message: "invalid" }),
  name: z.string().trim().min(1, { message: "required" }).max(LIMITS.name, { message: "too_long" }),
  partnerName: optionalText(LIMITS.name),
  phone: optionalText(40).refine((v) => v === undefined || isPlausiblePhone(v), { message: "invalid_phone" }),
  weddingDate: optionalText(10).refine((v) => v === undefined || parseWeddingDate(v) !== null, {
    message: "invalid_date",
  }),
  venue: optionalText(LIMITS.venue),
  message: optionalText(LIMITS.message),
  eventId: z.uuid().optional().catch(undefined),
  utm_source: optionalText(LIMITS.utm).catch(undefined),
  utm_medium: optionalText(LIMITS.utm).catch(undefined),
  utm_campaign: optionalText(LIMITS.utm).catch(undefined),
  utm_term: optionalText(LIMITS.utm).catch(undefined),
  utm_content: optionalText(LIMITS.utm).catch(undefined),
  fbclid: optionalText(LIMITS.utm).catch(undefined),
  website: z.string().optional(),
});

export type LeadInput = z.output<typeof baseSchema> & { answers: Record<string, string> };

/** Turns FormData into a plain object. `answers.<id>` fields are grouped under `answers`. */
export function formDataToObject(formData: FormData): Record<string, unknown> & { answers: Record<string, string> } {
  const out: Record<string, unknown> & { answers: Record<string, string> } = { answers: {} };
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue; // files are never expected
    if (key.startsWith("answers.")) out.answers[key.slice("answers.".length)] = value;
    else out[key] = value;
  }
  return out;
}

export type LeadValidation = { success: true; data: LeadInput } | { success: false; fieldErrors: LeadFieldErrors };

/**
 * Validates a submission. `config` comes from the campaign (`null` for the contact form): it decides
 * which core fields are required and which extra answers exist. Unknown answers are dropped.
 */
export function validateLead(input: Record<string, unknown>, config: LeadFormConfig | null): LeadValidation {
  const fieldErrors: LeadFieldErrors = {};
  const add = (key: string, code: LeadErrorCode) => {
    const list = (fieldErrors[key] ??= []);
    if (!list.includes(code)) list.push(code);
  };

  const parsed = baseSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const code = issue.message as LeadErrorCode;
      add(String(issue.path[0] ?? "form"), isErrorCode(code) ? code : "invalid");
    }
  }

  const data = parsed.success ? parsed.data : undefined;
  for (const field of config?.required ?? []) {
    const value = input[field];
    if (typeof value !== "string" || value.trim() === "") add(field satisfies CoreLeadField, "required");
  }

  const rawAnswers = (input.answers ?? {}) as Record<string, unknown>;
  const answers: Record<string, string> = {};
  for (const field of config?.fields ?? []) {
    const key = `answers.${field.id}`;
    const value = typeof rawAnswers[field.id] === "string" ? (rawAnswers[field.id] as string).trim() : "";
    if (!value) {
      if (field.required) add(key, "required");
      continue;
    }
    if (value.length > LIMITS.answer) add(key, "too_long");
    else if (field.kind === "select" && field.options && !field.options.includes(value)) add(key, "invalid");
    else if ((field.kind === "date" || field.kind === "month") && !parseWeddingDate(value)) add(key, "invalid_date");
    else answers[field.id] = value;
  }

  if (!data || Object.keys(fieldErrors).length > 0) return { success: false, fieldErrors };
  return { success: true, data: { ...data, answers } };
}

function isErrorCode(value: string): value is LeadErrorCode {
  return ["required", "invalid", "invalid_date", "too_long", "invalid_phone"].includes(value);
}
