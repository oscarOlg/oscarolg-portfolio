/**
 * "Consultar disponibilidad" links: WhatsApp with a pre-written message per page.
 * Messages live in src/content/whatsapp-messages.json (edit there, no code).
 */
import type { Locale } from "next-intl";
import messages from "@/content/whatsapp-messages.json";

export type WhatsAppMessageKind = "general" | "collection" | "portfolio" | "location" | "privacy";

const number = () => (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export function whatsappMessage(kind: WhatsAppMessageKind, locale: Locale, vars: Record<string, string> = {}): string {
  return messages[kind][locale].replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

export function whatsappHref(kind: WhatsAppMessageKind, locale: Locale, vars: Record<string, string> = {}): string {
  return `https://wa.me/${number()}?text=${encodeURIComponent(whatsappMessage(kind, locale, vars))}`;
}
