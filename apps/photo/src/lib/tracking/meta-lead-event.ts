/**
 * Builds the Meta Conversions API "Lead" event (docs/marketing/tracking-plan.md on claude/04-marketing).
 * Pure function: no network, no env, easy to test. No name or phone is sent (ADR 0011): Meta matches on
 * fbp/fbc, IP and user agent, plus the shared eventID for deduplication.
 */

export type LeadEventInput = {
  /** Same id the browser Pixel used (generated client-side), so Meta deduplicates. */
  eventId: string;
  eventTime: Date;
  /** The landing page URL the couple submitted from. */
  eventSourceUrl: string;
  /** Campaign slug and type. */
  contentName: string;
  contentCategory: string;
  /** @deprecated Ignored: no name is sent to Meta (ADR 0011). Kept until submitLead stops passing it. */
  name?: string | null;
  /** @deprecated Ignored: no phone is sent to Meta (ADR 0011). */
  phone?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  fbp?: string | null;
  fbc?: string | null;
};

export function buildLeadEvent(input: LeadEventInput) {
  const userData: Record<string, string> = {};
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
