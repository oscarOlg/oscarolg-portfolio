import "server-only";
import { buildLeadEvent, type LeadEventInput } from "./meta-lead-event";

/** Graph API version for the Conversions API. Bump deliberately (Meta supports each for ~2 years). */
const GRAPH_VERSION = "v23.0";

/**
 * Sends the server-side "Lead" to Meta. Call it inside `after()` in submitLead: it never throws,
 * so a Meta problem can't block storing the lead or opening WhatsApp. Logs carry no personal data.
 * Needs NEXT_PUBLIC_FB_PIXEL_ID and META_CAPI_ACCESS_TOKEN; does nothing without them.
 * META_TEST_EVENT_CODE (preview only) routes events to Events Manager → Test events.
 */
export async function sendMetaLeadEvent(input: LeadEventInput): Promise<void> {
  const pixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID;
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!pixelId || !token) return;
  const body: Record<string, unknown> = { data: [buildLeadEvent(input)] };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;
  // Token in the body, not the URL: URLs end up in logs and proxies.
  body.access_token = token;
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[meta-capi] Lead rejected", { eventId: input.eventId, status: res.status });
  } catch (error) {
    console.error("[meta-capi] Lead failed", { eventId: input.eventId, name: (error as Error)?.name });
  }
}
