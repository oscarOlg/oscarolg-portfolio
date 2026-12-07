"use client";
import type { ReactNode } from "react";
import { trackContact } from "@/lib/analytics";

/** A link to WhatsApp that records a "Contact" click with the page name (no personal data). */
export function WhatsAppCta({ href, page, className, children }: { href: string; page: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} onClick={() => trackContact(page)} className={className}>
      {children}
    </a>
  );
}
