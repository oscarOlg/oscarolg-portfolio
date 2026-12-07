import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import site from "@/content/site.json";
import { alternatesFor } from "@/lib/seo";
import { getTestimonials } from "@/lib/testimonials";
import { whatsappHref } from "@/lib/whatsapp-cta";

type Props = PageProps<"/[locale]/contacto">;

/** WhatsApp only (Oscar, 2026-12-07): no contact form. Giveaway forms stay on /landing/*. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor("/contacto", locale) };
}

export default async function ContactPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, testimonials] = await Promise.all([getTranslations("contact"), getTestimonials(locale)]);
  const next = t.raw("next") as string[];

  return (
    <>
      <SiteHeader locale={locale} languageHref="/contacto" />
      <main id="contenido" className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:grid-cols-[1fr_22rem] md:px-8 md:py-16">
        <div className="max-w-xl">
          <h1 className="font-serif text-4xl leading-tight">{t("title")}</h1>
          <p className="mt-3 text-lg text-muted">{t("intro")}</p>
          <WhatsAppCta href={whatsappHref("general", locale)} page="contacto" className={buttonClasses("primary", "mt-8 w-full sm:w-auto")}>
            <WhatsAppIcon />
            {t("cta")}
          </WhatsAppCta>

          <h2 className="mt-12 font-serif text-2xl">{t("nextTitle")}</h2>
          <ol className="mt-4 space-y-4">
            {next.map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold tabular-nums" aria-hidden="true">
                  {i + 1}
                </span>
                <p className="pt-1 text-lg">{step}</p>
              </li>
            ))}
          </ol>

          <p className="mt-10 text-muted">
            {t("elsewhere")}{" "}
            <a href={site.instagram} rel="noopener" className="inline-flex min-h-11 items-center font-bold text-accent-ink underline underline-offset-4">
              Instagram
            </a>{" "}
            ·{" "}
            <a href={site.facebook} rel="noopener" className="inline-flex min-h-11 items-center font-bold text-accent-ink underline underline-offset-4">
              Facebook
            </a>
          </p>
        </div>
        <aside className="space-y-10 md:pt-2">
          {testimonials.map((item) => (
            <Testimonial key={item.id} testimonial={item} locale={locale} className="sm:!grid-cols-[6rem_1fr]" />
          ))}
        </aside>
      </main>
      <SiteFooter />
    </>
  );
}
