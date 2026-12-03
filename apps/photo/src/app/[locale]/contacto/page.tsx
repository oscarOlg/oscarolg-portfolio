import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeadForm } from "@/components/landing/LeadForm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Testimonial } from "@/components/Testimonial";
import { alternatesFor } from "@/lib/seo";
import { getTestimonials } from "@/lib/testimonials";

type Props = PageProps<"/[locale]/contacto">;

const WHATSAPP = `https://wa.me/${(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "")}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("metaTitle"), description: t("metaDescription"), alternates: alternatesFor("/contacto", locale) };
}

export default async function ContactPage({ params }: Props) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const [t, testimonials] = await Promise.all([getTranslations("contact"), getTestimonials(locale)]);

  return (
    <>
      <SiteHeader locale={locale} languageHref="/contacto" />
      <main id="contenido" className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:grid-cols-[1fr_22rem] md:px-8 md:py-16">
        <div className="max-w-xl">
          <h1 className="font-serif text-4xl leading-tight">{t("title")}</h1>
          <p className="mt-3 text-lg text-muted">{t("intro")}</p>
          <p className="mt-3">
            {t("direct")}{" "}
            <a href={WHATSAPP} className="inline-flex min-h-11 items-center font-bold text-accent-ink underline underline-offset-4">
              {t("directCta")}
            </a>
          </p>
          <div className="mt-8">
            {/* source "contact": no campaign, only the name is required (ADR 0008). */}
            <LeadForm
              source="contact"
              coreFields={["partnerName", "weddingDate", "venue", "phone", "message"]}
              required={[]}
              fields={[]}
              labels={{ message: { label: t("message"), placeholder: t("messagePlaceholder") } }}
            />
          </div>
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
