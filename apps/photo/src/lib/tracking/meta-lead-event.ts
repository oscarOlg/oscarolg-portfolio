/**
 * Builds the Meta Conversions API "Lead" event (docs/marketing/tracking-plan.md on claude/04-marketing).
 * Pure function: no network, no env, easy to test. Personal data is only ever sent hashed (SHA-256).
 */
import { createHash } from "node:crypto";

export type LeadEventInput = {
  /** Same id the browser Pixel used (generated client-side), so Meta deduplicates. */
  eventId: string;
  eventTime: Date;
  /** The landing page URL the couple submitted from. */
  eventSourceUrl: string;
  /** Campaign slug and type. */
  contentName: string;
  contentCategory: string;
  /** Full name as typed ("Ana López"). Split into first/last, then hashed. */
  name?: string | null;
  /** Normalized phone (e.g. "+526561234567"). Hashed as digits with country code. */
  phone?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
};

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/** Lowercase, trimmed, accents removed (Meta's normalization for names). */
function normalizeName(value: string): string {
  return value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function buildLeadEvent(input: LeadEventInput) {
  const userData: Record<string, string | string[]> = {};
  const parts = input.name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (parts[0]) userData.fn = [sha256(normalizeName(parts[0]))];
  if (parts.length > 1) userData.ln = [sha256(normalizeName(parts.at(-1)!))];
  const phoneDigits = input.phone?.replace(/\D/g, "");
  // Only full numbers with country code (MX 52…, US 1…); anything else isn't useful to Meta.
  if (phoneDigits && phoneDigits.length >= 11) userData.ph = [sha256(phoneDigits)];
  if (input.ip) userData.client_ip_address = input.ip;
  if (input.userAgent) userData.client_user_agent = input.userAgent;
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;

  return {
    event_name: "Lead",
    event_time: Math.floor(input.eventTime.getTime() / 1000),
    event_id: input.eventId,
    action_source: "website",
    event_source_url: input.eventSourceUrl,
    user_data: userData,
    custom_data: { content_name: input.contentName, content_category: input.contentCategory },
  };
}
