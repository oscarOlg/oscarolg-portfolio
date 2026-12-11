// Builds the WhatsApp message and link a couple is sent to after the form is saved.
import type { Campaign, Locale } from "@oscarolg/db";
import type { LeadInput } from "./schema";
import { parseWeddingDate } from "./schema";

const LABELS = {
  es: { names: "Nombres", date: "Fecha de boda", venue: "Lugar", story: "Nuestra historia", priorities: "Lo más importante para nosotros" },
  en: { names: "Names", date: "Wedding date", venue: "Venue", story: "Our story", priorities: "What matters most to us" },
} as const;

/** Used by the contact form, and by campaigns that have no template yet. */
export const DEFAULT_TEMPLATES: Record<Locale, string> = {
  es: "¡Hola, Oscar! Me gustaría platicar sobre fotos para nuestra boda.\n\n{details}",
  en: "Hi Oscar! I'd love to talk about photos for our wedding.\n\n{details}",
};

export function formatWeddingDate(value: string, locale: Locale): string {
  const parsed = parseWeddingDate(value);
  if (!parsed) return value;
  const date = new Date(`${parsed.date}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    ...(parsed.precision === "day" ? { day: "numeric" } : {}),
  }).format(date);
}

type MessageInput = Pick<LeadInput, "name" | "answers"> &
  Partial<Pick<LeadInput, "partnerName" | "weddingDate" | "venue" | "message">>;

/**
 * Fills a template. Placeholders: {name} {partnerName} {couple} {weddingDate} {venue} {message}
 * {answers} (one "Question answer" line each) and {details} (everything above, ready to send).
 */
export function buildWhatsAppMessage(
  template: string,
  lead: MessageInput,
  locale: Locale,
  fields: Campaign["fields"] = [],
  /** What the `message` field asked: a campaign's love story, or the contact form's priorities. */
  messageKind: "story" | "priorities" = "story",
): string {
  const l = LABELS[locale];
  const couple = lead.partnerName ? `${lead.name} & ${lead.partnerName}` : lead.name;
  const weddingDate = lead.weddingDate ? formatWeddingDate(lead.weddingDate, locale) : "";
  const answers = fields
    .filter((f) => lead.answers[f.id])
    .map((f) => {
      const label = f.label.trim().replace(/:$/, "");
      // "¿Ya tienen fotógrafo? No" reads better than "¿Ya tienen fotógrafo?: No".
      return label.endsWith("?") ? `${label} ${lead.answers[f.id]}` : `${label}: ${lead.answers[f.id]}`;
    })
    .join("\n");

  const details = [
    [`${l.names}: ${couple}`, weddingDate && `${l.date}: ${weddingDate}`, lead.venue && `${l.venue}: ${lead.venue}`]
      .filter(Boolean)
      .join("\n"),
    lead.message ? `${l[messageKind]}:\n${lead.message}` : "",
    answers,
  ]
    .filter(Boolean)
    .join("\n\n");

  const values: Record<string, string> = {
    name: lead.name,
    partnerName: lead.partnerName ?? "",
    couple,
    weddingDate,
    venue: lead.venue ?? "",
    message: lead.message ?? "",
    answers,
    details,
  };
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match).trim();
}

/**
 * Adds the lead's short code at the end ("Código: #K7M2"). Oscar finds the lead in /admin by this code:
 * the database keeps no names or stories (ADR 0011), the conversation lives in WhatsApp.
 */
export function withLeadCode(message: string, code: string, locale: Locale): string {
  return `${message}\n\n${locale === "es" ? "Código" : "Code"}: #${code}`;
}

/** `https://wa.me/<number>?text=…`. The number comes from NEXT_PUBLIC_WHATSAPP_NUMBER (same as legacy). */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
