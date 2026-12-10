import type { Locale } from "next-intl";
import notice from "@/content/privacy-notice.json";

export type NoticeSection = { heading: string; paragraphs?: string[]; list?: string[] };
export type NoticePart = { text: string } | { placeholder: string } | { email: string };

/** True until Oscar fills in his legal name and privacy email (launch blocker, checklist step 4). */
export function privacyNoticeIncomplete(): boolean {
  return !notice.responsibleName || !notice.privacyEmail;
}

/**
 * Splits a notice sentence on {name} / {email} so the page can render the email as a link and a
 * missing value as a visibly marked placeholder (never an invented value).
 */
export function fillNotice(text: string, locale: Locale): NoticePart[] {
  const copy = notice[locale];
  return text.split(/(\{name\}|\{email\})/).filter(Boolean).map((piece): NoticePart => {
    if (piece === "{name}") {
      return notice.responsibleName ? { text: notice.responsibleName } : { placeholder: copy.placeholders.name };
    }
    if (piece === "{email}") {
      return notice.privacyEmail ? { email: notice.privacyEmail } : { placeholder: copy.placeholders.email };
    }
    return { text: piece };
  });
}

export function getPrivacyNotice(locale: Locale) {
  const copy = notice[locale];
  return { intro: copy.intro, sections: copy.sections as NoticeSection[], updated: copy.updated };
}
