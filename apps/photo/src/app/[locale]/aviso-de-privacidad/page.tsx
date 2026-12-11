import type { Locale } from "next-intl";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";
import { fillNotice, getPrivacyNotice } from "@/lib/privacy-notice";
import { whatsappHref } from "@/lib/whatsapp-cta";

export async function generateMetadata({ params }: PageProps<"/[locale]/aviso-de-privacidad">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "privacy" });
  return { title: t("title"), alternates: alternatesFor("/aviso-de-privacidad", locale) };
}

/** Aviso de privacidad (LFPDPPP). Text lives in src/content/privacy-notice.json. */
export default async function PrivacyPage({ params }: PageProps<"/[locale]/aviso-de-privacidad">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const notice = getPrivacyNotice(locale);
  const fill = (text: string) =>
    fillNotice(text, locale).map((part, i) =>
      "whatsapp" in part ? (
        <a key={i} href={whatsappHref("privacy", locale)} className="text-accent-ink underline underline-offset-2">
          {part.whatsapp}
        </a>
      ) : "placeholder" in part ? (
        <mark key={i} className="bg-accent/20 px-1 font-medium">
          {part.placeholder}
        </mark>
      ) : (
        part.text
      ),
    );

  return (
    <main id="contenido" className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="font-serif text-4xl">{t("title")}</h1>
      <p className="mt-6 text-lg">{fill(notice.intro)}</p>
      {notice.sections.map((section) => (
        <section key={section.heading} className="mt-10">
          <h2 className="font-serif text-2xl">{section.heading}</h2>
          {section.paragraphs?.map((p) => (
            <p key={p} className="mt-3">
              {fill(p)}
            </p>
          ))}
          {section.list && (
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {section.list.map((item) => (
                <li key={item}>{fill(item)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <p className="mt-10 text-sm text-muted">{notice.updated}</p>
    </main>
  );
}
