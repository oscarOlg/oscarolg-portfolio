import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FloatingCta, HIDE_FLOATING_CTA } from "@/components/cta/FloatingCta";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { Photo } from "@/components/Photo";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import site from "@/content/site.json";
import { alternatesFor } from "@/lib/seo";
import { getFeaturedTestimonial } from "@/lib/testimonials";
import { whatsappHref } from "@/lib/whatsapp-cta";

type Props = PageProps<"/[locale]/sobre-mi">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "about" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor("/sobre-mi", locale) };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, testimonial] = await Promise.all([getTranslations("about"), getFeaturedTestimonial(locale)]);
  const story = t.raw("story") as string[];
  const how = t.raw("how") as { title: string; body: string }[];
  // More photos of Oscar (working and not) go in site.json → oscarPhotos as he sends them.
  const photos = site.oscarPhotos;
  const wa = whatsappHref("general", locale);

  return (
    <>
      <SiteHeader locale={locale} languageHref="/sobre-mi" />
      <main id="contenido">
        <section className="mx-auto grid max-w-6xl gap-x-10 gap-y-6 px-4 py-12 md:grid-cols-2 md:px-8 md:py-16">
          <div className="md:col-start-2">
            <h1 className="font-serif text-4xl leading-tight md:text-5xl">{t("title")}</h1>
            <p className="mt-3 text-lg text-muted">{t("subtitle")}</p>
          </div>
          {photos[0] && (
            <Photo
              photo={photos[0]}
              locale={locale}
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="aspect-[4/5] w-full object-cover md:col-start-1 md:row-span-2 md:row-start-1"
            />
          )}
          <div className="md:col-start-2">
            {story.map((p, i) => (
              <p key={i} className="mb-4 text-lg">
                {p}
              </p>
            ))}
          </div>
        </section>

        {photos.length > 1 && (
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-4 md:grid-cols-3 md:px-8">
            {photos.slice(1).map((photo) => (
              <Photo key={photo.cloudinaryId} photo={photo} locale={locale} sizes="(min-width: 768px) 33vw, 50vw" className="aspect-[4/5] w-full object-cover" />
            ))}
          </div>
        )}

        <section className="border-y border-line bg-sand py-14" aria-labelledby="como-trabajo">
          <div className="mx-auto max-w-6xl px-4 md:px-8">
            <h2 id="como-trabajo" className="font-serif text-3xl md:text-4xl">
              {t("howTitle")}
            </h2>
            <ul className="mt-8 grid gap-8 md:grid-cols-3">
              {how.map((item) => (
                <li key={item.title}>
                  <h3 className="text-lg font-bold">{item.title}</h3>
                  <p className="mt-1 text-muted">{item.body}</p>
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

        <section className="mx-auto max-w-3xl px-4 pb-16 text-center" {...HIDE_FLOATING_CTA}>
          <h2 className="font-serif text-3xl md:text-4xl">{t("closingTitle")}</h2>
          <WhatsAppCta href={wa} page="sobre-mi-closing" className={buttonClasses("primary", "mt-6")}>
            {t("cta")}
          </WhatsAppCta>
        </section>
      </main>
      <SiteFooter />
      <FloatingCta href={wa} page="sobre-mi-floating" label={t("cta")} />
    </>
  );
}
