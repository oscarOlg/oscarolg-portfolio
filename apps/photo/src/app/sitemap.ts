import type { MetadataRoute } from "next";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getCampaignSlugs } from "@/lib/campaigns";
import { SITE_URL } from "@/lib/site-config";

type Href = Parameters<typeof getPathname>[0]["href"];

/** Every public page in both languages, with hreflang alternates. /admin is never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: Href[] = ["/", "/bodas", "/portafolio", "/locaciones", "/sobre-mi", "/contacto"];
  const campaigns: Href[] = (await getCampaignSlugs()).map((slug) => ({ pathname: "/landing/[slug]" as const, params: { slug } }));
  return [...pages, ...campaigns].map((href) => {
    const languages = Object.fromEntries(routing.locales.map((l) => [l, SITE_URL + getPathname({ locale: l, href })]));
    return { url: languages[routing.defaultLocale]!, alternates: { languages }, changeFrequency: "monthly" };
  });
}
