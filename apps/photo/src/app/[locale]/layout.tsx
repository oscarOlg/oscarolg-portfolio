import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider, type Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Analytics } from "@/components/tracking/Analytics";
import { routing } from "@/i18n/routing";
import { isIndexable } from "@/lib/site-config";
import { lato, playfair } from "../fonts";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = (await params) as { locale: Locale };
  const t = await getTranslations({ locale, namespace: "site" });
  return {
    metadataBase: new URL("https://www.oscarolgphoto.com"),
    title: { default: t("name"), template: `%s | ${t("name")}` },
    description: t("tagline"),
    // Off until the domain switch (SITE_INDEXING=on in Vercel Production). See docs/plan/launch-checklist.md.
    robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { siteName: t("name"), type: "website", locale: locale === "es" ? "es_MX" : "en_US", images: [{ url: "/og-image.jpg" }] },
  };
}

export const viewport: Viewport = { themeColor: "#f9f8f6" };

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "site" });

  return (
    <html lang={locale} className={`${playfair.variable} ${lato.variable}`}>
      <body className="bg-paper font-sans text-base text-ink antialiased">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-2"
        >
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        <Analytics
          pixelId={process.env.NEXT_PUBLIC_FB_PIXEL_ID}
          gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID}
          mode={process.env.VERCEL_ENV === "production" || process.env.TRACKING_PREVIEW === "on" ? "on" : "debug"}
        />
      </body>
    </html>
  );
}
