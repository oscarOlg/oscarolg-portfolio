"use server";
// The one Server Action behind every lead form (ADR 0008 §2).
// Order: validate → save → WhatsApp link → return. A database problem never blocks the couple.
import { type Locale, countLeadsFromIpSince, getDb, insertLead } from "@oscarolg/db";
import { headers } from "next/headers";
import { after } from "next/server";
import { randomUUID } from "node:crypto";
import { resolveCampaign } from "@/lib/campaigns";
import { formDataToObject, type LeadResult, parseWeddingDate, validateLead } from "@/lib/leads/schema";
import { normalizePhone } from "@/lib/leads/phone";
import { DEFAULT_TEMPLATES, buildWhatsAppMessage, buildWhatsAppUrl } from "@/lib/leads/whatsapp";
import { clientIp, hashIp, metaCookies } from "@/lib/server/request";
import { SITE_URL } from "@/lib/site-config";
import { sendMetaLeadEvent } from "@/lib/tracking/meta-capi";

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

  // 1. Campaign config (which fields are required): from the DB, or the fixture if the DB has no
  //    row or is down. With neither, only the basics are validated.
  const resolved = source === "contact" ? null : await resolveCampaign(source, locale);
  const campaign = resolved?.campaign ?? null;

  // 2. Validate.
  const result = validateLead(input, campaign);
  if (!result.success) return { ok: false, fieldErrors: result.fieldErrors };
  const lead = result.data;

  const template = campaign?.whatsappTemplate || DEFAULT_TEMPLATES[locale];
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    buildWhatsAppMessage(template, lead, locale, campaign?.fields, campaign ? "story" : "priorities"),
  );

  // Honeypot: real people never see the "website" field. Pretend it worked, save nothing.
  if (lead.website) return { ok: true, leadId: null, whatsappUrl, eventId };

  // 3. Rate limit + save. Request details are read first: Meta needs them even if the DB is down.
  const ip = await clientIp();
  const ipHash = ip ? hashIp(ip) : null;
  const { fbp, fbc } = await metaCookies(lead.fbclid);
  const userAgent = (await headers()).get("user-agent");
  let leadId: string | null = null;
  try {
    const db = getDb();
    if (ipHash) {
      const recent = await countLeadsFromIpSince(db, ipHash, new Date(Date.now() - RATE_LIMIT.windowMs));
      if (recent >= RATE_LIMIT.max) return { ok: false, fieldErrors: {}, formError: "rate_limited" };
    }

    const wedding = lead.weddingDate ? parseWeddingDate(lead.weddingDate) : null;
    leadId = await insertLead(db, {
      campaignId: resolved?.campaignId ?? null,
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

  // 4. Meta Conversions API "Lead" (docs/marketing/tracking-plan.md). after() runs it once the
  //    response is sent, so it never delays the couple. Same eventId as the browser Pixel → Meta
  //    counts one lead. Sent even if the DB failed: it's still a real entry. No-op without Meta env.
  const landingPath = source === "contact" ? "/contacto" : `/landing/${source}`;
  after(() =>
    sendMetaLeadEvent({
      eventId,
      eventTime: new Date(),
      eventSourceUrl: `${SITE_URL}${locale === "en" ? "/en" : ""}${landingPath}`,
      contentName: source,
      contentCategory: campaign?.type ?? "contact",
      name: lead.name,
      phone: lead.phone ? normalizePhone(lead.phone) : null,
      ip,
      userAgent,
      fbp,
      fbc,
    }),
  );

  return { ok: true, leadId, whatsappUrl, eventId };
}

/** Logs what failed without any personal data (no names, phones or stories in Vercel logs). */
function logDbError(step: string, eventId: string, error: unknown) {
  const e = error as { name?: string; code?: string };
  console.error(`[submitLead] ${step} failed`, { eventId, name: e?.name, code: e?.code });
}
