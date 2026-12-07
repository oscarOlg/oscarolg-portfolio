"use client";
import { useEffect, useState } from "react";
import { trackContact } from "@/lib/analytics";
import { WhatsAppIcon } from "./WhatsAppIcon";

/** Mark any element with this attribute to hide the phone bar while it's on screen (closing CTA, forms, other bars). */
export const HIDE_FLOATING_CTA = { "data-hide-floating-cta": "" } as const;

/**
 * Always-available "Consultar disponibilidad" (session 4 decision, replaces the old bubble).
 * Phones/tablets: slim bottom bar, hidden while a [data-hide-floating-cta] element is on screen.
 * Desktop (lg+): round button bottom-right, in the page margin, so it never covers text.
 */
export function FloatingCta({ href, page, label }: { href: string; page: string; label: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const targets = document.querySelectorAll("[data-hide-floating-cta]");
    if (targets.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setHidden(visible.size > 0);
    });
    targets.forEach((t) => observer.observe(t));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 px-4 pt-3 backdrop-blur transition-[transform,opacity] duration-300 motion-reduce:transition-none lg:hidden ${
          hidden ? "pointer-events-none translate-y-full opacity-0" : "translate-y-0 opacity-100"
        }`}
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        aria-hidden={hidden}
      >
        <a
          href={href}
          onClick={() => trackContact(page)}
          tabIndex={hidden ? -1 : 0}
          className="flex min-h-12 w-full items-center justify-center gap-2 bg-ink px-6 font-bold text-paper"
        >
          <WhatsAppIcon />
          {label}
        </a>
      </div>
      <a
        href={href}
        onClick={() => trackContact(page)}
        aria-label={label}
        title={label}
        className="fixed right-6 bottom-6 z-30 hidden size-14 items-center justify-center rounded-full bg-ink text-paper shadow-lg hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink lg:flex"
      >
        <WhatsAppIcon className="size-7" />
      </a>
    </>
  );
}
