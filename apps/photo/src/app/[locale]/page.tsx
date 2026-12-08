import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArtDirectedHero } from "@/components/ArtDirectedHero";
import { FloatingCta, HIDE_FLOATING_CTA } from "@/components/cta/FloatingCta";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { JsonLd } from "@/components/JsonLd";
import { Photo } from "@/components/Photo";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import site from "@/content/site.json";
import { Link } from "@/i18n/navigation";
import { getCampaign } from "@/lib/campaigns";
import { getSlotPhotos } from "@/lib/featured-photos";
import { whatsappHref } from "@/lib/whatsapp-cta";
import { alternatesFor, SITE_URL } from "@/lib/seo";
import { getFeaturedTestimonial } from "@/lib/testimonials";

type Props = PageProps<"/[locale]">;

/** The campaign promoted on the home page while it's active. */
const FEATURED_CAMPAIGN = "engagement-giveaway";

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "home" });
  return {
    title: { absolute: `${t("metaTitle")} | Oscar Olg Photography` },
    description: t("metaDescription"),
    alternates: alternatesFor("/", locale),
  };
}

export default async function Home({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, testimonial, campaign, [heroMobile], [heroDesktop], gallery, [approach]] = await Promise.all([
    getTranslations("home"),
    getFeaturedTestimonial(locale),
    getCampaign(FEATURED_CAMPAIGN, locale),
    getSlotPhotos("home-hero-mobile"),
    getSlotPhotos("home-hero-desktop"),
    getSlotPhotos("home-gallery"),
    getSlotPhotos("home-approach"),
  ]);
  const steps = t.raw("steps") as { title: string; body: string }[];
  const wa = whatsappHref("general", locale);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ProfessionalService",
          name: "Oscar Olg Photography",
          description: t("metaDescription"),
          url: SITE_URL,
          image: heroDesktop?.cloudinaryId,
          email: site.email,
          areaServed: [
            { "@type": "City", name: "Ciudad Juárez" },
            { "@type": "City", name: "El Paso" },
          ],
          address: { "@type": "PostalAddress", addressLocality: "Ciudad Juárez", addressRegion: "Chihuahua", addressCountry: "MX" },
          sameAs: [site.instagram, site.facebook],
        }}
      />
      <SiteHeader locale={locale} languageHref="/" overlay />

      <main id="contenido">
        <section className="relative flex min-h-[92svh] items-end overflow-hidden bg-ink">
          {heroMobile && heroDesktop && <ArtDirectedHero mobile={heroMobile} desktop={heroDesktop} locale={locale} />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent md:bg-gradient-to-r md:from-ink/75 md:via-ink/30" aria-hidden="true" />
          <div className="relative mx-auto w-full max-w-6xl px-4 pt-32 pb-10 text-paper md:px-8 md:pb-20">
            <div className="max-w-xl">
              <h1 className="font-serif text-4xl leading-tight md:text-6xl">
                {t("titleA")} <em className="block">{t("titleB")}</em>
              </h1>
              <p className="mt-4 text-lg text-paper/90">{t("subtitle")}</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <WhatsAppCta href={wa} page="home-hero" className={buttonClasses("accent")}>
                  {t("cta")}
                </WhatsAppCta>
                <Link href="/portafolio" className="inline-flex min-h-12 items-center justify-center px-2 font-bold text-paper underline underline-offset-4">
                  {t("portfolioLink")}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {testimonial && (
          <section className="mx-auto max-w-3xl px-4 py-14">
            <Testimonial testimonial={testimonial} locale={locale} />
          </section>
        )}

        <section className="bg-sand py-14" aria-labelledby="momentos">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <h2 id="momentos" className="font-serif text-3xl md:text-4xl">
              {t("galleryTitle")}
            </h2>
            <p className="mt-2 text-muted">{t("galleryIntro")}</p>
            <div className="mt-8 columns-2 gap-3 md:columns-3 [&>*]:mb-3">
              {gallery.map((photo) => (
                <Photo key={photo.cloudinaryId} photo={photo} locale={locale} sizes="(min-width: 768px) 33vw, 50vw" className="w-full break-inside-avoid" />
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:px-8">
          {approach && <Photo photo={approach} locale={locale} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[4/5] w-full object-cover" />}
          <div>
            <h2 className="font-serif text-3xl md:text-4xl">{t("approachTitle")}</h2>
            {(t.raw("approach") as string[]).map((p, i) => (
              <p key={i} className="mt-4 text-lg">
                {p}
              </p>
            ))}
            <Link href="/bodas" className={buttonClasses("secondary", "mt-8")}>
              {t("approachCta")}
            </Link>
          </div>
        </section>

        <section className="border-y border-line py-14" aria-labelledby="proceso">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <h2 id="proceso" className="font-serif text-3xl md:text-4xl">
              {t("processTitle")}
            </h2>
            <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <li key={step.title}>
                  <span className="flex size-9 items-center justify-center rounded-full bg-accent font-bold tabular-nums" aria-hidden="true">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 text-lg font-bold">{step.title}</h3>
                  <p className="mt-1 text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {campaign && (
          <section className="px-4 py-14 md:px-8">
            <div className="mx-auto grid max-w-6xl overflow-hidden bg-ink text-paper md:grid-cols-2">
              {campaign.images.hero && (
                <div className="relative aspect-[3/2] md:aspect-auto">
                  <Photo photo={campaign.images.hero} locale={locale} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                </div>
              )}
              <div className="p-6 md:p-10">
                {campaign.copy.eyebrow && <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">{campaign.copy.eyebrow}</p>}
                <h2 className="mt-2 font-serif text-3xl">{campaign.copy.title}</h2>
                {campaign.copy.prize && <p className="mt-3 text-paper/85">{campaign.copy.prize}</p>}
                <Link href={{ pathname: "/landing/[slug]", params: { slug: campaign.slug } }} className={buttonClasses("accent", "mt-6")}>
                  {campaign.copy.cta}
                </Link>
              </div>
            </div>
          </section>
        )}

        <section className="mx-auto max-w-3xl px-4 pb-16 text-center" {...HIDE_FLOATING_CTA}>
          <h2 className="font-serif text-3xl md:text-4xl">{t("closingTitle")}</h2>
          <p className="mt-3 text-lg text-muted">{t("closingBody")}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <WhatsAppCta href={wa} page="home-closing" className={buttonClasses("primary")}>
              {t("cta")}
            </WhatsAppCta>
          </div>
        </section>
      </main>

      <SiteFooter />
      <FloatingCta href={wa} page="home-floating" label={t("cta")} />
    </>
  );
}
