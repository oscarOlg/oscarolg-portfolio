import { buttonClasses } from "@oscarolg/ui";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** Placeholder until the real home page (next step after the campaign landing). */
export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const site = await getTranslations("site");
  return (
    <main id="contenido" className="mx-auto flex min-h-dvh max-w-2xl flex-col items-start justify-center gap-6 px-4">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-muted">{site("name")}</p>
      <h1 className="font-serif text-4xl">{t("title")}</h1>
      <p className="text-lg text-muted">{t("body")}</p>
      <Link href={{ pathname: "/landing/[slug]", params: { slug: "engagement-giveaway" } }} className={buttonClasses("primary")}>
        {t("cta")}
      </Link>
    </main>
  );
}
