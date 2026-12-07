/**
 * Browser tracking helpers (docs/marketing/tracking-plan.md on claude/04-marketing).
 * Rules: no personal data in any parameter; every function is a no-op if the scripts aren't loaded.
 */
type Fbq = (cmd: "track", event: string, params?: Record<string, string>, options?: { eventID: string }) => void;
type Gtag = (cmd: "event", event: string, params?: Record<string, unknown>) => void;

function sdk() {
  if (typeof window === "undefined") return {};
  return window as unknown as { fbq?: Fbq; gtag?: Gtag };
}

/** "Consultar disponibilidad" / WhatsApp tap. `page` is a key like "home-hero" or "bodas-coleccion-clasica". */
export function trackContact(page: string): void {
  const { fbq, gtag } = sdk();
  fbq?.("track", "Contact", { content_name: page });
  gtag?.("event", "contact", { content_name: page });
}

/** A campaign landing or the investment page was viewed. */
export function trackViewContent(name: string): void {
  const { fbq, gtag } = sdk();
  fbq?.("track", "ViewContent", { content_name: name });
  gtag?.("event", "view_item", { items: [{ item_name: name }] });
}

/** Giveaway entry stored. `eventId` is shared with the server-side (CAPI) Lead so Meta deduplicates. */
export function trackLead(eventId: string, campaignSlug: string, campaignType: string): void {
  const { fbq, gtag } = sdk();
  fbq?.("track", "Lead", { content_name: campaignSlug, content_category: campaignType }, { eventID: eventId });
  gtag?.("event", "generate_lead", { content_name: campaignSlug, content_category: campaignType });
}

/** Pixel PageView on client-side navigations (the base code sends the first one). */
export function trackPageView(): void {
  sdk().fbq?.("track", "PageView");
}
