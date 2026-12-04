/**
 * Wedding collections and extras for /bodas (and later the /guia picker).
 * Prices are never in the repo: the fixture has `priceMxn: null` ("Inversión a consultar").
 * Session 3 swaps the body of `getWeddingOffer` to read the packages table (DB first, this
 * fixture as fallback), like campaigns.ts.
 */
import type { Locale } from "next-intl";
import offer from "@/content/wedding-offer.json";
import type { Photo } from "./photos";

export type WeddingCollection = {
  slug: string;
  name: string;
  tagline: string;
  hours: number;
  /** Whole pesos, or null when not set (shown as "a consultar"). */
  priceMxn: number | null;
  /** The "La más elegida" card. */
  highlighted: boolean;
  engagementIncluded: boolean;
  features: string[];
};

export type WeddingExtra = { slug: string; name: string; note: string; priceMxn: number | null };

export type WeddingOffer = {
  hero: { mobile: Photo; desktop: Photo };
  strip: Photo[];
  collections: WeddingCollection[];
  extras: WeddingExtra[];
};

export async function getWeddingOffer(locale: Locale): Promise<WeddingOffer> {
  return {
    hero: offer.hero,
    strip: offer.strip,
    collections: offer.collections.map((c) => ({
      slug: c.slug,
      name: c.name[locale],
      tagline: c.tagline[locale],
      hours: c.hours,
      priceMxn: c.priceMxn,
      highlighted: c.highlighted,
      engagementIncluded: c.engagementIncluded,
      features: c.features[locale],
    })),
    extras: offer.extras.map((e) => ({ slug: e.slug, name: e.name[locale], note: e.note[locale], priceMxn: e.priceMxn })),
  };
}

/** "$12,900 MXN" style, per locale. */
export function formatMxn(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-MX", {
    style: "currency",
    currency: "MXN",
    currencyDisplay: "symbol",
    maximumFractionDigits: 0,
  }).format(amount);
}
