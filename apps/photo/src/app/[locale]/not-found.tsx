import { buttonClasses } from "@oscarolg/ui";
import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/SiteFooter";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <>
      <main id="contenido" className="mx-auto flex min-h-[70dvh] max-w-2xl flex-col items-start justify-center gap-4 px-4 py-16">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-muted">404</p>
        <h1 className="font-serif text-4xl">{t("title")}</h1>
        <p className="text-lg text-muted">{t("body")}</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className={buttonClasses("primary")}>
            {t("home")}
          </Link>
          <Link href="/portafolio" className={buttonClasses("secondary")}>
            {t("portfolio")}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
