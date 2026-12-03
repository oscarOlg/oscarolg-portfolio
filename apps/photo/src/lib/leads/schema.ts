/**
 * Lead form contract (ADR 0008 §2). Session 3 owns this file and the action. This is session 2's
 * first version, written to the ADR so the forms can be built now. Session 3 may replace it.
 */
import { z } from "zod";
import type { Campaign, CoreField } from "@/lib/campaigns";

export const LEAD_ERROR_CODES = ["required", "invalid", "invalid_date", "too_long", "invalid_phone"] as const;
export type LeadErrorCode = (typeof LEAD_ERROR_CODES)[number];

export type LeadResult =
  | { ok: true; leadId: string | null; whatsappUrl: string; eventId: string }
  | { ok: false; fieldErrors: Partial<Record<string, LeadErrorCode[]>>; formError?: "rate_limited" | "server" };

export const UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "fbclid"] as const;

const MAX: Record<CoreField, number> = {
  name: 120,
  partnerName: 120,
  phone: 40,
  weddingDate: 10,
  venue: 200,
  message: 3000,
};

/**
 * One text field: trims, treats "" as missing, then checks required, length and an optional rule.
 * Error messages are LeadErrorCodes. `map` transforms a valid value (e.g. normalize the phone).
 */
const text = (
  max: number,
  required: boolean,
  check?: (v: string) => LeadErrorCode | null,
  map: (v: string) => string = (v) => v,
) =>
  z
    .string("invalid")
    .optional()
    .transform((raw, ctx) => {
      const v = (raw ?? "").trim();
      if (!v) {
        if (required) ctx.addIssue({ code: "custom", message: "required" });
        return undefined;
      }
      const problem = v.length > max ? "too_long" : (check?.(v) ?? null);
      if (problem) ctx.addIssue({ code: "custom", message: problem });
      return map(v);
    });

/** "656 123 4567" → "+526561234567"; "(915) 555-0100" → "+19155550100". Unknown shapes stay as typed. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const usAreaCodes = ["915", "575", "432", "505"]; // El Paso and nearby
  if (digits.length === 10) return `${usAreaCodes.includes(digits.slice(0, 3)) ? "+1" : "+52"}${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (digits.length === 12 && digits.startsWith("52")) return `+${digits}`;
  return raw.trim();
}

export function leadSchema(campaign: Pick<Campaign, "coreFields" | "required" | "fields">) {
  const isRequired = (f: CoreField) => f === "name" || campaign.required.includes(f);
  const shape: Record<string, z.ZodType> = {
    source: z.string().min(1, "required"),
    locale: z.enum(["es", "en"], "invalid"),
    eventId: z.uuid("invalid"),
    website: z.string().max(0, "invalid").optional(),
  };
  for (const f of new Set<CoreField>(["name", ...campaign.coreFields])) {
    if (f === "weddingDate") {
      shape[f] = text(MAX[f], isRequired(f), (v) => (/^\d{4}-\d{2}(-\d{2})?$/.test(v) ? null : "invalid_date"));
    } else if (f === "phone") {
      shape[f] = text(MAX[f], isRequired(f), (v) => (v.replace(/\D/g, "").length >= 7 ? null : "invalid_phone"), normalizePhone);
    } else {
      shape[f] = text(MAX[f], isRequired(f));
    }
  }
  for (const field of campaign.fields) {
    const options = field.options;
    shape[`answers.${field.id}`] = text(field.kind === "textarea" ? 3000 : 300, field.required, (v) =>
      options && !options.includes(v) ? "invalid" : null,
    );
  }
  for (const key of UTM_FIELDS) shape[key] = text(300, false);
  return z.object(shape);
}

/** Validates FormData against the campaign. Field error keys match FormData names. */
export function parseLead(formData: FormData, campaign: Pick<Campaign, "coreFields" | "required" | "fields">) {
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") raw[k] = v;
  const result = leadSchema(campaign).safeParse(raw);
  if (result.success) return { success: true as const, data: result.data as Record<string, string | undefined> };
  const fieldErrors: Partial<Record<string, LeadErrorCode[]>> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    const code = (LEAD_ERROR_CODES as readonly string[]).includes(issue.message) ? (issue.message as LeadErrorCode) : "invalid";
    (fieldErrors[key] ??= []).push(code);
  }
  return { success: false as const, fieldErrors };
}
