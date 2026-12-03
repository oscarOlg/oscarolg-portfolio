import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

type Href = Parameters<typeof getPathname>[0]["href"];

/** canonical + hreflang (es, en, x-default → Spanish) for a page. */
export function alternatesFor(href: Href, locale: Locale): Metadata["alternates"] {
  const languages = Object.fromEntries(routing.locales.map((l) => [l, getPathname({ locale: l, href })]));
  return {
    canonical: getPathname({ locale, href }),
    languages: { ...languages, "x-default": languages[routing.defaultLocale] },
  };
}

export const SITE_URL = "https://www.oscarolgphoto.com";
