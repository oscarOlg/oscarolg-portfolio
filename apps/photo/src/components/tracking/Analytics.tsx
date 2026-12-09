"use client";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { trackPageView } from "@/lib/analytics";

/**
 * Meta Pixel + GA4. `mode`:
 *  - "on": load (production, or a preview with TRACKING_PREVIEW=on),
 *  - "debug": load only when the URL has ?debug_tracking=1 (previews/local, for verification).
 * Not rendered on /admin (separate root layout). No personal data is ever sent from the browser.
 */
const noop = () => () => {};
const wantsDebug = () => new URLSearchParams(window.location.search).has("debug_tracking");

export function Analytics({ pixelId, gaId, mode }: { pixelId?: string; gaId?: string; mode: "on" | "debug" }) {
  const debug = useSyncExternalStore(noop, wantsDebug, () => false);
  const enabled = mode === "on" || debug;
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  // Pixel PageView on client-side navigations only (the base code sends the first one).
  // GA4 tracks them itself (enhanced measurement).
  useEffect(() => {
    if (pathname === lastPath.current) return;
    lastPath.current = pathname;
    if (enabled) trackPageView();
  }, [pathname, enabled]);

  if (!enabled) return null;
  return (
    <>
      {pixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(pixelId)});fbq('track','PageView');`}
        </Script>
      )}
      {gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`}
          </Script>
        </>
      )}
    </>
  );
}
