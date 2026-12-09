import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArtDirectedHero } from "@/components/ArtDirectedHero";
import { FloatingCta, HIDE_FLOATING_CTA } from "@/components/cta/FloatingCta";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { JsonLd } from "@/components/JsonLd";
import { Photo } from "@/components/Photo";
import { TrackViewContent } from "@/components/tracking/TrackViewContent";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import { whatsappHref } from "@/lib/whatsapp-cta";
import { alternatesFor } from "@/lib/seo";
import { getFeaturedTestimonial } from "@/lib/testimonials";
import { formatMxn, getWeddingOffer, type WeddingCollection } from "@/lib/wedding-offer";

type Props = PageProps<"/[locale]/bodas">;


// Safety net: re-read daily (keeps KV cache writes low, ADR 0007). Saves in /admin/paquetes refresh this
// page right away (revalidatePath).
export const revalidate = 86400;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "weddings" });
  return { title: { absolute: `${t("metaTitle")} | Oscar Olg Photography` }, description: t("metaDescription"), alternates: alternatesFor("/bodas", locale) };
}

export default async function WeddingsPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, offer, testimonial] = await Promise.all([getTranslations("weddings"), getWeddingOffer(locale), getFeaturedTestimonial(locale)]);
  const expect = t.raw("expect") as { title: string; body: string }[];
  const faq = t.raw("faq") as { q: string; a: string }[];
  const wa = whatsappHref("general", locale);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <SiteHeader locale={locale} languageHref="/bodas" overlay />

      <main id="contenido">
        <section className="relative flex min-h-[80svh] items-end overflow-hidden bg-ink">
          <ArtDirectedHero mobile={offer.hero.mobile} desktop={offer.hero.desktop} locale={locale} />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent md:bg-gradient-to-r md:from-ink/75 md:via-ink/30" aria-hidden="true" />
          <div className="relative mx-auto w-full max-w-6xl px-4 pt-32 pb-10 text-paper md:px-8 md:pb-20">
            <div className="max-w-xl">
              <h1 className="font-serif text-4xl leading-tight md:text-5xl">{t("title")}</h1>
              <p className="mt-4 text-lg text-paper/90">{t("intro")}</p>
              <WhatsAppCta href={wa} page="bodas-hero" className={buttonClasses("accent", "mt-6 w-full sm:w-auto")}>
                {t("cta")}
              </WhatsAppCta>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 md:px-8" aria-labelledby="esperar">
          <h2 id="esperar" className="font-serif text-3xl md:text-4xl">
            {t("expectTitle")}
          </h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            {expect.map((item) => (
              <li key={item.title}>
                <h3 className="text-lg font-bold">{item.title}</h3>
                <p className="mt-1 text-muted">{item.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-10 grid grid-cols-3 gap-2 md:gap-3">
            {offer.strip.map((photo) => (
              <Photo key={photo.cloudinaryId} photo={photo} locale={locale} sizes="(min-width: 768px) 33vw, 33vw" className="aspect-[4/5] w-full object-cover" />
            ))}
          </div>
        </section>

        <section className="bg-sand py-14" aria-labelledby="colecciones">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <h2 id="colecciones" className="font-serif text-3xl md:text-4xl">
              {t("collectionsTitle")}
            </h2>
            <p className="mt-2 text-muted">{t("collectionsIntro")}</p>

            <div className="mt-8 grid items-start gap-6 lg:grid-cols-3">
              {offer.collections.map((c) => (
                <CollectionCard key={c.slug} collection={c} locale={locale} />
              ))}
            </div>

            <div className="mt-6 border border-line bg-paper p-6 md:flex md:items-center md:justify-between md:gap-8">
              <div>
                <h3 className="font-serif text-2xl">{t("customTitle")}</h3>
                <p className="mt-2 text-muted">{t("customBody")}</p>
              </div>
              <WhatsAppCta href={wa} page="bodas-custom" className={buttonClasses("secondary", "mt-4 w-full shrink-0 md:mt-0 md:w-auto")}>
                {t("cta")}
              </WhatsAppCta>
            </div>

            <h3 className="mt-12 font-serif text-2xl">{t("extrasTitle")}</h3>
            <p className="mt-1 text-muted">{t("extrasIntro")}</p>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {offer.extras.map((e) => (
                <li key={e.slug} className="flex items-baseline justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="font-bold">{e.name}</p>
                    <p className="text-sm text-muted">{e.note}</p>
                  </div>
                  {e.priceMxn !== null && <p className="shrink-0 tabular-nums">{formatMxn(e.priceMxn, locale)}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {testimonial && (
          <section className="mx-auto max-w-3xl px-4 py-14">
            <Testimonial testimonial={testimonial} locale={locale} />
          </section>
        )}

        <section className="mx-auto max-w-3xl px-4 pb-14" aria-labelledby="preguntas">
          <h2 id="preguntas" className="font-serif text-3xl md:text-4xl">
            {t("faqTitle")}
          </h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faq.map((f) => (
              <details key={f.q} className="group py-2">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 font-bold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden="true" className="text-xl text-muted transition-transform group-open:rotate-45 motion-reduce:transition-none">
                    +
                  </span>
                </summary>
                <p className="pb-3 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-16 text-center" {...HIDE_FLOATING_CTA}>
          <h2 className="font-serif text-3xl md:text-4xl">{t("closingTitle")}</h2>
          <p className="mt-3 text-lg text-muted">{t("closingBody")}</p>
          <WhatsAppCta href={wa} page="bodas-closing" className={buttonClasses("primary", "mt-6")}>
            {t("cta")}
          </WhatsAppCta>
        </section>
      </main>

      <SiteFooter />
      <FloatingCta href={wa} page="bodas-floating" label={t("cta")} />
      <TrackViewContent name="bodas" />
    </>
  );
}

async function CollectionCard({ collection: c, locale }: { collection: WeddingCollection; locale: Locale }) {
  const t = await getTranslations("weddings");
  return (
    <article
      className={`flex flex-col border bg-paper p-6 ${c.highlighted ? "order-first border-ink shadow-lg lg:order-none lg:-my-3 lg:py-9" : "border-line"}`}
      aria-labelledby={`col-${c.slug}`}
    >
      {c.highlighted && <p className="mb-3 self-start bg-ink px-3 py-1 text-sm font-bold text-paper">{t("popular")}</p>}
      <h3 id={`col-${c.slug}`} className="font-serif text-3xl">
        {c.name}
      </h3>
      <p className="mt-1 text-muted italic">{c.tagline}</p>
      <p className="mt-4 text-lg">
        {c.priceMxn !== null ? (
          <>
            <span className="text-muted">{t("from")}</span> <span className="font-bold tabular-nums">{formatMxn(c.priceMxn, locale)}</span>
          </>
        ) : (
          <span className="text-muted">{t("priceOnRequest")}</span>
        )}
      </p>
      <p className="mt-1 font-bold">{t("hours", { hours: c.hours })}</p>
      <ul className="mt-4 space-y-2">
        {c.features.map((f) => (
          <li key={f} className="flex gap-2">
            <span aria-hidden="true" className="text-accent-ink">
              ✓
            </span>
            {f}
          </li>
        ))}
        <li className="flex gap-2">
          <span aria-hidden="true" className="text-accent-ink">
            {c.engagementIncluded ? "✓" : "+"}
          </span>
          <span className={c.engagementIncluded ? "font-bold" : "text-muted"}>{c.engagementIncluded ? t("engagementIncluded") : t("engagementExtra")}</span>
        </li>
      </ul>
      <WhatsAppCta
        href={whatsappHref("collection", locale, { collection: c.name })}
        page={`bodas-coleccion-${c.slug}`}
        className={buttonClasses(c.highlighted ? "primary" : "secondary", "mt-6 w-full")}
      >
        {t("cta")}
      </WhatsAppCta>
    </article>
  );
}
