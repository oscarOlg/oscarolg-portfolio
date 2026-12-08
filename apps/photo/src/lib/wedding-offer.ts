/**
 * Wedding collections and extras for /bodas (and later the /guia picker).
 * Source of truth: the `packages` table (service "wedding"), edited in /admin. The fixture
 * src/content/wedding-offer.json is the fallback when there's no DB, it fails, or nothing is
 * visible yet. Prices are never in the repo: the fixture has `priceMxn: null` ("Inversión a consultar").
 */
import {
  DatabaseNotConfiguredError,
  type NewPackage,
  type Package,
  getDb,
  listVisiblePackages,
} from "@oscarolg/db";
import type { Locale } from "next-intl";
import offer from "@/content/wedding-offer.json";
import { getSlotPhotos } from "./featured-photos";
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

const SERVICE = "wedding";

/** The fixture as `packages` rows (for the seed script). Prices stay null. */
export function weddingOfferSeedRows(): NewPackage[] {
  return [
    ...offer.collections.map((c, i) => ({
      service: SERVICE,
      kind: "collection" as const,
      slug: c.slug,
      nameEs: c.name.es,
      nameEn: c.name.en,
      taglineEs: c.tagline.es,
      taglineEn: c.tagline.en,
      hours: c.hours,
      priceMxn: null,
      highlighted: c.highlighted,
      engagementIncluded: c.engagementIncluded,
      featuresEs: c.features.es,
      featuresEn: c.features.en,
      visible: true,
      position: i,
    })),
    ...offer.extras.map((e, i) => ({
      service: SERVICE,
      kind: "extra" as const,
      slug: e.slug,
      nameEs: e.name.es,
      nameEn: e.name.en,
      noteEs: e.note.es,
      noteEn: e.note.en,
      priceMxn: null,
      visible: true,
      position: i,
    })),
  ];
}

async function dbPackages(): Promise<Package[]> {
  try {
    return await listVisiblePackages(getDb(), SERVICE);
  } catch (error) {
    if (!(error instanceof DatabaseNotConfiguredError)) {
      console.error("[wedding-offer] database read failed, using fixture", { name: (error as Error)?.name });
    }
    return [];
  }
}

const en = (es: string | null, enValue: string | null, locale: Locale) => (locale === "en" && enValue ? enValue : (es ?? ""));

export async function getWeddingOffer(locale: Locale): Promise<WeddingOffer> {
  const [rows, heroMobile, heroDesktop, strip] = await Promise.all([
    dbPackages(),
    getSlotPhotos("weddings-hero-mobile"),
    getSlotPhotos("weddings-hero-desktop"),
    getSlotPhotos("weddings-strip"),
  ]);
  const hero = { mobile: heroMobile[0] ?? offer.hero.mobile, desktop: heroDesktop[0] ?? offer.hero.desktop };

  const collections = rows.filter((r) => r.kind === "collection");
  if (collections.length === 0) {
    // Nothing in the DB yet: the fixture, without prices.
    return {
      hero,
      strip,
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

  return {
    hero,
    strip,
    collections: collections.map((r) => ({
      slug: r.slug,
      name: en(r.nameEs, r.nameEn, locale),
      tagline: en(r.taglineEs, r.taglineEn, locale),
      hours: r.hours ?? 0,
      priceMxn: r.priceMxn,
      highlighted: r.highlighted,
      engagementIncluded: r.engagementIncluded,
      features: locale === "en" && r.featuresEn.length ? r.featuresEn : r.featuresEs,
    })),
    extras: rows
      .filter((r) => r.kind === "extra")
      .map((r) => ({ slug: r.slug, name: en(r.nameEs, r.nameEn, locale), note: en(r.noteEs, r.noteEn, locale), priceMxn: r.priceMxn })),
  };
}

/** "$10,000 MXN" style, per locale. */
export function formatMxn(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "es-MX", {
    style: "currency",
    currency: "MXN",
    currencyDisplay: "symbol",
    maximumFractionDigits: 0,
  }).format(amount);
}
