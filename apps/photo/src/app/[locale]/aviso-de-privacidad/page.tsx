import type { Locale } from "next-intl";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/aviso-de-privacidad">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "privacy" });
  return { title: t("title"), alternates: alternatesFor("/aviso-de-privacidad", locale) };
}

/** Placeholder. The real aviso de privacidad (LFPDPPP) comes from session 6. */
export default async function PrivacyPage({ params }: PageProps<"/[locale]/aviso-de-privacidad">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  return (
    <main id="contenido" className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="font-serif text-4xl">{t("title")}</h1>
      <p className="mt-6 text-lg">{t("pending")}</p>
    </main>
  );
}
