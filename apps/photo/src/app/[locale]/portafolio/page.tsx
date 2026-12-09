import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FloatingCta, HIDE_FLOATING_CTA } from "@/components/cta/FloatingCta";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { PortfolioGrid } from "@/components/portfolio/PortfolioGrid";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import { Link } from "@/i18n/navigation";
import { getSlotPhotos } from "@/lib/featured-photos";
import { photoAlt } from "@/lib/photos";
import { whatsappHref } from "@/lib/whatsapp-cta";
import { alternatesFor } from "@/lib/seo";
import { getFeaturedTestimonial } from "@/lib/testimonials";

type Props = PageProps<"/[locale]/portafolio">;

// Photos are chosen and ordered in /admin ("Mostrar en: Portafolio"); saves refresh right away, daily as a
// safety net (keeps KV cache writes low, ADR 0007).
export const revalidate = 86400;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "portfolio" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor("/portafolio", locale) };
}

export default async function PortfolioPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, photos, testimonial] = await Promise.all([getTranslations("portfolio"), getSlotPhotos("portfolio"), getFeaturedTestimonial(locale)]);

  return (
    <>
      <SiteHeader locale={locale} languageHref="/portafolio" />
      <main id="contenido">
        <div className="mx-auto max-w-6xl px-2 py-10 md:px-8 md:py-14">
          <div className="px-2 md:px-0">
            <h1 className="font-serif text-4xl md:text-5xl">{t("title")}</h1>
            <p className="mt-3 max-w-xl text-lg text-muted">{t("intro")}</p>
          </div>
          <div className="mt-8">
            <PortfolioGrid
              photos={photos.map((p) => ({ src: p.cloudinaryId, width: p.width, height: p.height, alt: photoAlt(p, locale) }))}
            />
          </div>
        </div>

        {testimonial && (
          <section className="mx-auto max-w-3xl px-4 py-12">
            <Testimonial testimonial={testimonial} locale={locale} />
          </section>
        )}

        <section className="mx-auto max-w-3xl px-4 pb-16 text-center" {...HIDE_FLOATING_CTA}>
          <h2 className="font-serif text-3xl md:text-4xl">{t("closingTitle")}</h2>
          <p className="mt-3 text-lg text-muted">{t("closingBody")}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <WhatsAppCta href={whatsappHref("portfolio", locale)} page="portafolio-closing" className={buttonClasses("primary")}>
              {t("cta")}
            </WhatsAppCta>
            <Link href="/bodas" className={buttonClasses("secondary")}>
              {t("collections")}
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
      <FloatingCta href={whatsappHref("portfolio", locale)} page="portafolio-floating" label={t("cta")} />
    </>
  );
}
