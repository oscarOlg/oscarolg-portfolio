import "server-only";
import { FUNNEL_STEPS, type CapiFunnelEvent, getDb, getLead, getLeadHistory, markCapiEventSent } from "@oscarolg/db";
import { buildFunnelEvent } from "@/lib/tracking/meta-funnel-event";

/** Same Graph API version as the Lead event (lib/tracking/meta-capi.ts). */
const GRAPH_VERSION = "v23.0";
const reached = (statuses: string[], step: (typeof FUNNEL_STEPS)[number]) =>
  statuses.some((s) => FUNNEL_STEPS.indexOf(s as (typeof FUNNEL_STEPS)[number]) >= FUNNEL_STEPS.indexOf(step));

/**
 * After Oscar updates a lead in /admin: tells Meta (once) when the video call was booked
 * ("Llamada agendada": Schedule, Oscar 2026-12-11, ADR 0011)
 * and when it was booked with a value (Purchase). Skips leads without Meta cookies (manual leads,
 * ad blockers). Never throws; logs carry no personal data. No-op without the Meta env vars.
 */
export async function syncFunnelEvents(leadId: string): Promise<void> {
  const pixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID;
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!pixelId || !token) return;
  try {
    const db = getDb();
    const lead = await getLead(db, leadId);
    if (!lead || (!lead.fbp && !lead.fbc)) return;
    const statuses = [...(await getLeadHistory(db, leadId)).map((h) => h.status), lead.status];

    const due: [CapiFunnelEvent, "Schedule" | "Purchase"][] = [];
    if (!lead.capiScheduleSentAt && reached(statuses, "llamada_agendada")) due.push(["schedule", "Schedule"]);
    if (!lead.capiPurchaseSentAt && reached(statuses, "apartado") && lead.bookedValueMxn != null) due.push(["purchase", "Purchase"]);

    for (const [kind, name] of due) {
      // Token in the body, not the URL: URLs end up in logs and proxies.
      const body: Record<string, unknown> = {
        access_token: token,
        data: [
          buildFunnelEvent({
            name,
            leadId,
            eventTime: new Date(),
            source: lead.source,
            fbp: lead.fbp,
            fbc: lead.fbc,
            valueMxn: lead.bookedValueMxn,
          }),
        ],
      };
      if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;
      const ok = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixelId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
      })
        .then((r) => r.ok)
        .catch(() => false);
      // Marked only once Meta said OK: if this run is cut short, the next save simply sends it again.
      // Two saves at the same moment may both send; Meta drops the duplicate (same event_id).
      if (ok) await markCapiEventSent(db, leadId, kind);
      else console.error("[meta-capi] funnel event failed", { leadId, event: name });
    }
  } catch (error) {
    console.error("[meta-capi] funnel events skipped", { leadId, name: (error as Error)?.name });
  }
}
