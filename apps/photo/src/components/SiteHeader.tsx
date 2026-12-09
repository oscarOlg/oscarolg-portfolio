import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ComponentProps } from "react";

type Href = ComponentProps<typeof Link>["href"];

/**
 * Site header. `overlay` sits on top of a dark hero photo (light text); otherwise it's a normal bar.
 * `languageHref` is this page's own href, so the switch keeps you on the same page in the other language.
 * Nav links are added here as pages are built.
 */
export async function SiteHeader({ locale, languageHref, overlay = false }: { locale: Locale; languageHref: Href; overlay?: boolean }) {
  const t = await getTranslations("nav");
  const site = await getTranslations("site");
  const other: Locale = locale === "es" ? "en" : "es";
  const link = "inline-flex min-h-11 items-center px-2 text-sm font-bold underline-offset-4 hover:underline";
  const links = [
    { href: "/portafolio", label: t("portfolio") },
    { href: "/bodas", label: t("weddings") },
    { href: "/locaciones", label: t("locations") },
    { href: "/sobre-mi", label: t("about") },
    { href: "/contacto", label: t("contact") },
  ] as const;

  return (
    <header
      className={
        overlay
          ? "absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-ink/60 to-transparent text-paper"
          : "border-b border-line bg-paper text-ink"
      }
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-lg uppercase tracking-[0.15em]" translate="no">
          Oscar Olg
        </Link>
        <div className="flex items-center gap-1">
          {/* Desktop: links inline. */}
          <nav aria-label={t("menu")} className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={link}>
                {l.label}
              </Link>
            ))}
          </nav>
          <Link href={languageHref} locale={other} lang={other} hrefLang={other} title={site("switchLanguageLabel")} className={link}>
            {site("switchLanguage")}
          </Link>
          {/* Phones: a <details> menu, works without JavaScript. */}
          <details className="group relative lg:hidden">
            <summary className={`${link} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>{t("menu")}</summary>
            <nav
              aria-label={t("menu")}
              className="absolute right-0 top-full z-40 mt-2 flex min-w-48 flex-col border border-line bg-paper p-2 text-ink shadow-lg"
            >
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="inline-flex min-h-11 items-center px-3 font-bold hover:bg-sand">
                  {l.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
