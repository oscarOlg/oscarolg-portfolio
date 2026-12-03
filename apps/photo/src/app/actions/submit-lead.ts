"use server";
/**
 * Lead Server Action (ADR 0008 §2). Session 3 owns it and adds: saving the lead, the rate limit and
 * the Conversions API call in after(). Until then entries go to WhatsApp only, like the live site.
 */
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getCampaign } from "@/lib/campaigns";
import { parseLead, type LeadResult } from "@/lib/leads/schema";
import { fillTemplate, formatWeddingDate, whatsappUrl } from "@/lib/whatsapp";

export async function submitLead(_prev: LeadResult | null, formData: FormData): Promise<LeadResult> {
  const requested = formData.get("locale");
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const campaign = await getCampaign(String(formData.get("source") ?? ""), locale);
  if (!campaign) return { ok: false, fieldErrors: {}, formError: "server" };

  const parsed = parseLead(formData, campaign);
  if (!parsed.success) return { ok: false, fieldErrors: parsed.fieldErrors };
  const lead = parsed.data;

  // TODO(session 3): rate limit, save lead (leadId), Conversions API in after().
  const text = fillTemplate(campaign.whatsappTemplate, {
    ...lead,
    weddingDate: formatWeddingDate(lead.weddingDate, locale),
  });
  return { ok: true, leadId: null, whatsappUrl: whatsappUrl(text), eventId: lead.eventId! };
}
