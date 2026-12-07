/**
 * Minimal click tracking (session 4 decision): a "Contact" event with the page name only,
 * never personal data. Works with whatever is loaded (Meta Pixel `fbq`, GA4 `gtag`); a no-op if
 * neither is. Session 4 adds the scripts and the server-side events.
 */
type Fbq = (cmd: "track", event: string, params?: Record<string, string>) => void;
type Gtag = (cmd: "event", event: string, params?: Record<string, string>) => void;

export function trackContact(page: string): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as { fbq?: Fbq; gtag?: Gtag };
  w.fbq?.("track", "Contact", { content_name: page });
  w.gtag?.("event", "contact", { page });
}
