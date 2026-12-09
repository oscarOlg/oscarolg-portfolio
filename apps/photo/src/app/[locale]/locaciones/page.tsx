import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FloatingCta, HIDE_FLOATING_CTA } from "@/components/cta/FloatingCta";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { JsonLd } from "@/components/JsonLd";
import { FavouriteButton, FavouritesProvider } from "@/components/locations/Favourites";
import { Photo } from "@/components/Photo";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import { Link } from "@/i18n/navigation";
import { getCampaign } from "@/lib/campaigns";
import { getLocationCategories, type PhotoLocation } from "@/lib/locations";
import { whatsappHref } from "@/lib/whatsapp-cta";
import { alternatesFor, SITE_URL } from "@/lib/seo";
import { getFeaturedTestimonial } from "@/lib/testimonials";

type Props = PageProps<"/[locale]/locaciones">;

/** The campaign promoted at the bottom while it's active (same as the home page). */
const FEATURED_CAMPAIGN = "engagement-giveaway";

export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "locations" });
  return { title: { absolute: `${t("metaTitle")} | Oscar Olg` }, description: t("metaDescription"), alternates: alternatesFor("/locaciones", locale) };
}

export default async function LocationsPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, categories, testimonial, campaign] = await Promise.all([
    getTranslations("locations"),
    getLocationCategories(locale),
    getFeaturedTestimonial(locale),
    getCampaign(FEATURED_CAMPAIGN, locale),
  ]);
  const all = categories.flatMap((c) => c.locations);
  const names = Object.fromEntries(all.map((l) => [l.slug, l.name]));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t("title"),
          itemListElement: all.map((l, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: { "@type": "Place", name: l.name, hasMap: l.mapsUrl, address: { "@type": "PostalAddress", addressLocality: "Ciudad Juárez", addressRegion: "Chihuahua", addressCountry: "MX" } },
          })),
          url: `${SITE_URL}/locaciones`,
        }}
      />
      <SiteHeader locale={locale} languageHref="/locaciones" />
      <FavouritesProvider names={names}>
        <main id="contenido" className="pb-24">
          <div className="mx-auto max-w-6xl px-4 py-10 md:px-8 md:py-14">
            <h1 className="max-w-3xl font-serif text-4xl leading-tight md:text-5xl">{t("title")}</h1>
            <p className="mt-3 max-w-2xl text-lg text-muted">{t("intro")}</p>

            <nav aria-label={t("jump")} className="mt-6 flex flex-wrap gap-2">
              {categories.map((c) => (
                <a key={c.id} href={`#${c.id}`} className="inline-flex min-h-11 items-center border border-line bg-white px-4 text-sm font-bold hover:border-ink">
                  {c.short}
                </a>
              ))}
            </nav>

            {categories.map((c) => (
              <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`} className="mt-14">
                <h2 id={`${c.id}-title`} className="font-serif text-3xl">
                  {c.name}
                </h2>
                <p className="mt-1 text-muted">{c.description}</p>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {c.locations.map((l) => (
                    <LocationCard key={l.slug} location={l} locale={locale} />
                  ))}
                </ul>
              </section>
            ))}

            <p className="mt-12 max-w-2xl text-sm text-muted">{t("costNote")}</p>
          </div>

          {testimonial && (
            <section className="mx-auto max-w-3xl px-4 py-10">
              <Testimonial testimonial={testimonial} locale={locale} />
            </section>
          )}

          <section className="mx-auto max-w-3xl px-4 pb-10 text-center" {...HIDE_FLOATING_CTA}>
            <h2 className="font-serif text-3xl md:text-4xl">{campaign ? campaign.copy.title : t("ctaTitle")}</h2>
            <p className="mt-3 text-lg text-muted">{campaign ? (campaign.copy.prize ?? campaign.copy.intro) : t("ctaBody")}</p>
            {campaign ? (
              <Link href={{ pathname: "/landing/[slug]", params: { slug: campaign.slug } }} className={buttonClasses("primary", "mt-6")}>
                {campaign.copy.cta}
              </Link>
            ) : (
              <WhatsAppCta href={whatsappHref("general", locale)} page="locaciones-closing" className={buttonClasses("primary", "mt-6")}>
                {t("cta")}
              </WhatsAppCta>
            )}
          </section>
        </main>
      </FavouritesProvider>
      <SiteFooter />
      <FloatingCta href={whatsappHref("general", locale)} page="locaciones-floating" label={t("cta")} />
    </>
  );
}

async function LocationCard({ location: l, locale }: { location: PhotoLocation; locale: Locale }) {
  const t = await getTranslations("locations");
  return (
    <li className="flex flex-col border border-line bg-white">
      {l.photo && <Photo photo={l.photo} locale={locale} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="aspect-[4/5] w-full object-cover" />}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="pt-2 text-lg font-bold">{l.name}</h3>
          <FavouriteButton slug={l.slug} name={l.name} />
        </div>
        {(l.cost || l.bestTime) && (
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
            {l.bestTime && <span>{t(`bestTime.${l.bestTime}`)}</span>}
            {l.cost && <span>{l.cost === "free" ? t("free") : t("paid")}</span>}
          </p>
        )}
        {l.note && <p className="mt-2">{l.note}</p>}
        <a href={l.mapsUrl} rel="noopener" className="mt-auto inline-flex min-h-11 items-center self-start pt-3 font-bold text-accent-ink underline underline-offset-4">
          {t("directions")} <span aria-hidden="true">&nbsp;↗</span>
        </a>
      </div>
    </li>
  );
}
