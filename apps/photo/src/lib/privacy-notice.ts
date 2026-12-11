import type { Locale } from "next-intl";
import notice from "@/content/privacy-notice.json";

export type NoticeSection = { heading: string; paragraphs?: string[]; list?: string[] };
export type NoticePart = { text: string } | { placeholder: string } | { whatsapp: string };

/**
 * Splits a notice sentence so the page can render `[[text]]` as a WhatsApp link (the privacy
 * contact channel) and a missing `{name}` as a visibly marked placeholder (never an invented value).
 */
export function fillNotice(text: string, locale: Locale, name: string | null = notice.responsibleName): NoticePart[] {
  return text
    .split(/(\{name\}|\[\[[^\]]+\]\])/)
    .filter(Boolean)
    .map((piece): NoticePart => {
      if (piece === "{name}") {
        return name ? { text: name } : { placeholder: notice[locale].placeholders.name };
      }
      if (piece.startsWith("[[")) return { whatsapp: piece.slice(2, -2) };
      return { text: piece };
    });
}

export function getPrivacyNotice(locale: Locale) {
  const copy = notice[locale];
  return { intro: copy.intro, sections: copy.sections as NoticeSection[], updated: copy.updated };
}
