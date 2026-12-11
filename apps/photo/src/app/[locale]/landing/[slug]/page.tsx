import { buttonClasses } from "@oscarolg/ui";
import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Photo } from "@/components/Photo";
import { LeadForm } from "@/components/landing/LeadForm";
import { StickyCta } from "@/components/landing/StickyCta";
import { TrackViewContent } from "@/components/tracking/TrackViewContent";
import { getPathname, Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { WhatsAppCta } from "@/components/cta/WhatsAppCta";
import { getCampaignPage, getCampaignSlugs } from "@/lib/campaigns";
import cloudinaryLoader from "@/lib/cloudinary-loader";
import { getFeaturedTestimonial } from "@/lib/testimonials";
import { whatsappHref } from "@/lib/whatsapp-cta";
import site from "@/content/site.json";

const FORM_ID = "participar";
const HERO_ID = "inicio";

type Props = PageProps<"/[locale]/landing/[slug]">;

// Safety net: re-read hourly. Saves in /admin refresh the affected pages right away (revalidatePath).
export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getCampaignSlugs()).map((slug) => ({ slug }));
}

const href = (slug: string) => ({ pathname: "/landing/[slug]" as const, params: { slug } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  const found = await getCampaignPage(slug, locale);
  if (!found) return {};
  const { campaign } = found;
  const languages = Object.fromEntries(routing.locales.map((l) => [l, getPathname({ locale: l, href: href(slug) })]));
  if (!found.open) {
    // Closed: generic text only. Link previews shouldn't advertise a promotion that ended, and a draft
    // that never launched mustn't leak its title or photo. Kept out of Google.
    const t = await getTranslations({ locale, namespace: "landing" });
    return {
      title: t("closedTitle"),
      description: t("closedText"),
      robots: { index: false, follow: true },
      openGraph: { title: t("closedTitle"), description: t("closedText"), locale, images: [{ url: "/og-image.jpg" }] },
    };
  }
  return {
    title: campaign.copy.metaTitle,
    description: campaign.copy.metaDescription ?? campaign.copy.intro,
    alternates: {
      canonical: getPathname({ locale, href: href(slug) }),
      languages: { ...languages, "x-default": languages[routing.defaultLocale] },
    },
    openGraph: {
      title: campaign.copy.metaTitle,
      description: campaign.copy.metaDescription ?? campaign.copy.intro,
      locale,
      // Share preview = the campaign's hero photo (1200 px wide), or the site default.
      images: [{ url: campaign.images.hero ? cloudinaryLoader({ src: campaign.images.hero.cloudinaryId, width: 1200 }) : "/og-image.jpg" }],
    },
  };
}

export default async function CampaignLanding({ params }: Props) {
  const { locale, slug } = (await params) as { locale: Locale; slug: string };
  setRequestLocale(locale);
  const found = await getCampaignPage(slug, locale);
  if (!found) notFound();
  const { campaign } = found;
  if (!found.open) return <CampaignClosed locale={locale} slug={slug} />;
  const [t, siteT, testimonial] = await Promise.all([
    getTranslations("landing"),
    getTranslations("site"),
    getFeaturedTestimonial(locale),
  ]);
  const { copy, images } = campaign;
  const cta = copy.cta ?? t("cta");
  const otherLocale: Locale = locale === "es" ? "en" : "es";

  return (
    <>
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-ink/60 to-transparent px-4 py-4 text-paper md:px-8">
        <p className="font-serif text-lg tracking-[0.15em] uppercase" translate="no">
          Oscar Olg
        </p>
        <Link
          href={href(slug)}
          locale={otherLocale}
          lang={otherLocale}
          hrefLang={otherLocale}
          title={siteT("switchLanguageLabel")}
          className="inline-flex min-h-11 items-center px-2 text-sm font-bold underline-offset-4 hover:underline"
        >
          {siteT("switchLanguage")}
        </Link>
      </header>

      <main id="contenido">
        {/* Hero: photo first, promise, one action. */}
        <section id={HERO_ID} className="relative flex min-h-[88svh] items-end overflow-hidden bg-ink">
          {images.hero && <Photo photo={images.hero} locale={locale} fill priority sizes="100vw" className="object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/50 to-ink/20 md:bg-gradient-to-r md:from-ink/80 md:via-ink/40 md:to-transparent" aria-hidden="true" />
          <div className="relative mx-auto w-full max-w-6xl px-4 pt-32 pb-10 text-paper md:px-8 md:pb-16">
            <div className="max-w-xl">
              {copy.eyebrow && <p className="text-sm font-bold uppercase tracking-[0.2em] text-paper/85">{copy.eyebrow}</p>}
              <h1 className="mt-3 font-serif text-4xl leading-tight md:text-6xl">{copy.title}</h1>
              <p className="mt-4 max-w-xl text-lg text-paper/90">{copy.intro}</p>
              {copy.prize && (
                <p className="mt-4 inline-block border border-paper/40 px-3 py-1 text-sm">{copy.prize}</p>
              )}
              <div className="mt-6">
                <a href={`#${FORM_ID}`} className={buttonClasses("accent", "w-full sm:w-auto")}>
                  {cta}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* How it works + social proof, right before the form. */}
        <section className="mx-auto max-w-3xl px-4 py-14">
          <h2 className="font-serif text-3xl">{copy.stepsTitle}</h2>
          <ol className="mt-6 space-y-5">
            {copy.steps.map((step, i) => (
              <li key={i} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold tabular-nums" aria-hidden="true">
                  {i + 1}
                </span>
                <p className="pt-1 text-lg">{step}</p>
              </li>
            ))}
          </ol>

          {testimonial && (
            <figure className="mt-12 grid grid-cols-[6rem_1fr] items-start gap-5 border-t border-line pt-10 sm:grid-cols-[10rem_1fr] sm:items-center">
              {testimonial.photo && (
                <Photo photo={testimonial.photo} locale={locale} sizes="(min-width: 640px) 160px, 96px" className="aspect-[4/5] w-full object-cover" />
              )}
              <div>
                <blockquote className="font-serif text-lg leading-relaxed sm:text-xl">“{testimonial.quote}”</blockquote>
                <figcaption className="mt-3 font-bold">{testimonial.names}</figcaption>
              </div>
            </figure>
          )}
        </section>

        {/* The form. */}
        <section id={FORM_ID} className="bg-sand py-14" aria-labelledby={`${FORM_ID}-title`}>
          <div className="mx-auto max-w-xl px-4">
            <h2 id={`${FORM_ID}-title`} className="font-serif text-3xl">{copy.formTitle}</h2>
            <p className="mt-3 text-muted">{copy.formIntro}</p>
            <div className="mt-8">
              <LeadForm source={campaign.slug} campaignType={campaign.type} coreFields={campaign.coreFields} required={campaign.required} fields={campaign.fields} />
            </div>
          </div>
        </section>

        {images.gallery.length > 0 && (
          <section className="mx-auto max-w-5xl px-4 py-14">
            <h2 className="font-serif text-3xl">{t("galleryTitle")}</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {images.gallery.map((photo) => (
                <Photo key={photo.cloudinaryId} photo={photo} locale={locale} sizes="(min-width: 640px) 33vw, 100vw" className="aspect-[4/3] w-full object-cover" />
              ))}
            </div>
          </section>
        )}

        <section className="mx-auto grid max-w-5xl items-center gap-8 px-4 pb-16 sm:grid-cols-2">
          <Photo photo={site.oscarPhotos[0]!} locale={locale} sizes="(min-width: 640px) 50vw, 100vw" className="aspect-[4/5] w-full object-cover" />
          <div>
            <h2 className="font-serif text-3xl">{copy.aboutTitle}</h2>
            {copy.about.map((p, i) => (
              <p key={i} className="mt-4 text-lg">
                {p}
              </p>
            ))}
            <a href={`#${FORM_ID}`} className={buttonClasses("secondary", "mt-8")}>
              {cta}
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 pt-8 pb-28 text-sm text-muted md:pb-8">
        <div className="mx-auto max-w-3xl space-y-3">
          {copy.rules && <p>{copy.rules}</p>}
          <p>
            <Link href="/aviso-de-privacidad" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-ink">
              {siteT("privacy")}
            </Link>
          </p>
          <p>
            © {new Date().getFullYear()} {siteT("name")}. {siteT("rights")}
          </p>
        </div>
      </footer>

      <StickyCta label={cta} heroId={HERO_ID} formId={FORM_ID} />
      <TrackViewContent name={campaign.slug} />
    </>
  );
}

/**
 * Shown when a campaign is switched off in /admin. Meta ads can keep sending people here
 * (/landing/engagement-giveaway above all), so this page must never be a 404: it thanks them and
 * hands them to WhatsApp instead.
 */
async function CampaignClosed({ locale, slug }: { locale: Locale; slug: string }) {
  const [t, siteT] = await Promise.all([getTranslations("landing"), getTranslations("site")]);
  const otherLocale: Locale = locale === "es" ? "en" : "es";
  return (
    <>
      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-ink/60 to-transparent px-4 py-4 text-paper md:px-8">
        <Link href="/" className="font-serif text-lg tracking-[0.15em] uppercase" translate="no">
          Oscar Olg
        </Link>
        <Link
          href={href(slug)}
          locale={otherLocale}
          lang={otherLocale}
          hrefLang={otherLocale}
          title={siteT("switchLanguageLabel")}
          className="inline-flex min-h-11 items-center px-2 text-sm font-bold underline-offset-4 hover:underline"
        >
          {siteT("switchLanguage")}
        </Link>
      </header>
      <main id="contenido">
        {/* No campaign photo or copy here: generic, so a draft that never launched reveals nothing. */}
        <section className="relative flex min-h-[88svh] items-end overflow-hidden bg-ink">
          <div className="relative mx-auto w-full max-w-6xl px-4 pt-32 pb-12 text-paper md:px-8 md:pb-16">
            <div className="max-w-xl">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-paper/85">{t("closedEyebrow")}</p>
              <h1 className="mt-3 font-serif text-4xl leading-tight md:text-6xl">{t("closedTitle")}</h1>
              <p className="mt-4 text-lg text-paper/90">{t("closedText")}</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <WhatsAppCta href={whatsappHref("general", locale)} page={`landing-closed-${slug}`} className={buttonClasses("accent", "w-full sm:w-auto")}>
                  {t("closedCta")}
                </WhatsAppCta>
                <Link href="/bodas" className="inline-flex min-h-12 items-center justify-center px-6 font-bold text-paper underline underline-offset-4">
                  {t("closedSecondary")}
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="border-t border-line px-4 py-8 text-sm text-muted">
        <div className="mx-auto max-w-3xl space-y-3">
          <p>
            <Link href="/aviso-de-privacidad" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-ink">
              {siteT("privacy")}
            </Link>
          </p>
          <p>
            © {new Date().getFullYear()} {siteT("name")}. {siteT("rights")}
          </p>
        </div>
      </footer>
    </>
  );
}
