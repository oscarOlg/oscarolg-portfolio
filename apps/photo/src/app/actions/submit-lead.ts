"use server";
// The one Server Action behind every lead form (ADR 0008 §2).
// Order: validate → save → WhatsApp link → return. A database problem never blocks the couple.
import {
  type CampaignRow,
  type Locale,
  countLeadsFromIpSince,
  getCampaignRow,
  getDb,
  insertLead,
  toCampaign,
} from "@oscarolg/db";
import { randomUUID } from "node:crypto";
import { formDataToObject, type LeadResult, parseWeddingDate, validateLead } from "@/lib/leads/schema";
import { normalizePhone } from "@/lib/leads/phone";
import { DEFAULT_TEMPLATES, buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/leads/whatsapp";
import { clientIp, hashIp, metaCookies } from "@/lib/server/request";

/** At most this many leads per visitor (hashed IP) in the window. Real couples send one. */
const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 };

export async function submitLead(_prev: LeadResult | null, formData: FormData): Promise<LeadResult> {
  const input = formDataToObject(formData);
  const locale: Locale = input.locale === "en" ? "en" : "es";
  const source = typeof input.source === "string" ? input.source : "contact";
  // Made in the browser so the Pixel and the Conversions API share it; made here if JS was off.
  const eventId =
    typeof input.eventId === "string" && /^[0-9a-f-]{36}$/i.test(input.eventId) ? input.eventId : randomUUID();
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

  // 1. Campaign config (which fields are required). If the DB is down we validate the basics only.
  let campaignRow: CampaignRow | null = null;
  try {
    if (source !== "contact") campaignRow = await getCampaignRow(getDb(), source);
  } catch (error) {
    logDbError("campaign", eventId, error);
  }
  const campaign = campaignRow ? toCampaign(campaignRow, locale) : null;

  // 2. Validate.
  const result = validateLead(input, campaign);
  if (!result.success) return { ok: false, fieldErrors: result.fieldErrors };
  const lead = result.data;

  const template = campaign?.whatsappTemplate || DEFAULT_TEMPLATES[locale];
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, buildWhatsAppMessage(template, lead, locale, campaign?.fields));

  // Honeypot: real people never see the "website" field. Pretend it worked, save nothing.
  if (lead.website) return { ok: true, leadId: null, whatsappUrl, eventId };

  // 3. Rate limit + save.
  let leadId: string | null = null;
  try {
    const db = getDb();
    const ip = await clientIp();
    const ipHash = ip ? hashIp(ip) : null;
    if (ipHash) {
      const recent = await countLeadsFromIpSince(db, ipHash, new Date(Date.now() - RATE_LIMIT.windowMs));
      if (recent >= RATE_LIMIT.max) return { ok: false, fieldErrors: {}, formError: "rate_limited" };
    }

    const wedding = lead.weddingDate ? parseWeddingDate(lead.weddingDate) : null;
    const { fbp, fbc } = await metaCookies(lead.fbclid);
    leadId = await insertLead(db, {
      campaignId: campaignRow?.id ?? null,
      source: lead.source,
      locale,
      name: lead.name,
      partnerName: lead.partnerName ?? null,
      phone: lead.phone ? normalizePhone(lead.phone) : null,
      phoneRaw: lead.phone ?? null,
      weddingDate: wedding?.date ?? null,
      weddingDatePrecision: wedding?.precision ?? null,
      venue: lead.venue ?? null,
      message: lead.message ?? null,
      answers: lead.answers,
      utmSource: lead.utm_source ?? null,
      utmMedium: lead.utm_medium ?? null,
      utmCampaign: lead.utm_campaign ?? null,
      utmTerm: lead.utm_term ?? null,
      utmContent: lead.utm_content ?? null,
      fbclid: lead.fbclid ?? null,
      fbp,
      fbc,
      eventId,
      ipHash,
    });
  } catch (error) {
    logDbError("insert", eventId, error);
  }

  // 4. Session 4 adds the Meta Conversions API "Lead" event here, inside `after()` from
  //    "next/server", so it runs after the response and never delays the couple.

  return { ok: true, leadId, whatsappUrl, eventId };
}

/** Logs what failed without any personal data (no names, phones or stories in Vercel logs). */
function logDbError(step: string, eventId: string, error: unknown) {
  const e = error as { name?: string; code?: string };
  console.error(`[submitLead] ${step} failed`, { eventId, name: e?.name, code: e?.code });
}
