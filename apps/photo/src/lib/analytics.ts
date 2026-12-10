/**
 * Browser tracking helpers (Meta Pixel only; GA4 removed, ADR 0011) (docs/marketing/tracking-plan.md on claude/04-marketing).
 * Rules: no personal data in any parameter; every function is a no-op if the scripts aren't loaded.
 */
type Fbq = (cmd: "track", event: string, params?: Record<string, string>, options?: { eventID: string }) => void;

function sdk() {
  if (typeof window === "undefined") return {};
  return window as unknown as { fbq?: Fbq };
}

/** "Consultar disponibilidad" / WhatsApp tap. `page` is a key like "home-hero" or "bodas-coleccion-clasica". */
export function trackContact(page: string): void {
  const { fbq } = sdk();
  fbq?.("track", "Contact", { content_name: page });
}

/** A campaign landing or the investment page was viewed. */
export function trackViewContent(name: string): void {
  const { fbq } = sdk();
  fbq?.("track", "ViewContent", { content_name: name });
}

/** Giveaway entry stored. `eventId` is shared with the server-side (CAPI) Lead so Meta deduplicates. */
export function trackLead(eventId: string, campaignSlug: string, campaignType: string): void {
  const { fbq } = sdk();
  fbq?.("track", "Lead", { content_name: campaignSlug, content_category: campaignType }, { eventID: eventId });
}

/** Pixel PageView on client-side navigations (the base code sends the first one). */
export function trackPageView(): void {
  sdk().fbq?.("track", "PageView");
}
