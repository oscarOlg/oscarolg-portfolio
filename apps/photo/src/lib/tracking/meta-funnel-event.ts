/**
 * Conversions API events for what happens after the form, in WhatsApp (ADR 0011, option a):
 * "Schedule" when the free session is booked, "Purchase" when the couple books the wedding.
 * Oscar triggers them by updating the lead's status in /admin. They carry only Meta's own cookie ids
 * (fbp/fbc) saved with the lead: no name, phone, IP or user agent. Pure: no network, no env.
 */
export type FunnelEventInput = {
  name: "Schedule" | "Purchase";
  leadId: string;
  eventTime: Date;
  /** Campaign slug (or "contact"), same as the Lead event's content_name. */
  source: string;
  fbp: string | null;
  fbc: string | null;
  /** Purchase only: total booked value in MXN. */
  valueMxn?: number | null;
};

export function buildFunnelEvent(input: FunnelEventInput) {
  const userData: Record<string, string> = {};
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;
  return {
    event_name: input.name,
    event_time: Math.floor(input.eventTime.getTime() / 1000),
    // Stable per lead and event, so a retry is deduplicated by Meta.
    event_id: `${input.leadId}-${input.name.toLowerCase()}`,
    // Happened outside the website (WhatsApp, recorded in our admin).
    action_source: "system_generated",
    user_data: userData,
    custom_data: {
      content_name: input.source,
      ...(input.name === "Purchase" && input.valueMxn != null ? { value: input.valueMxn, currency: "MXN" } : {}),
    },
  };
}
