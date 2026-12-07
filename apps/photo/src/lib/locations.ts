/**
 * Photo locations for /locaciones. Phase 1: src/content/locations.json (Oscar's list).
 * Phase 2 (session 3): a `locations` table + /admin editor; swap the body of getLocations to read
 * the DB first with this fixture as fallback, like campaigns.ts. Pages don't change.
 */
import type { Locale } from "next-intl";
import data from "@/content/locations.json";
import type { Photo } from "./photos";

export type LocationCost = "free" | "paid_or_permit";
export type BestTime = "morning" | "midday" | "sunset" | "any";

export type PhotoLocation = {
  slug: string;
  name: string;
  mapsUrl: string;
  cost: LocationCost | null;
  bestTime: BestTime | null;
  note: string | null;
  photo: Photo | null;
};

export type LocationCategory = { id: string; name: string; short: string; description: string; locations: PhotoLocation[] };

type Localized = { es: string; en?: string };
const pick = (v: Localized | null, locale: Locale) => (v ? (locale === "en" && v.en ? v.en : v.es) : null);

export async function getLocationCategories(locale: Locale): Promise<LocationCategory[]> {
  return data.categories.map((c) => ({
    id: c.id,
    name: pick(c.name, locale)!,
    short: pick(c.short, locale)!,
    description: pick(c.description, locale)!,
    locations: data.locations
      .filter((l) => l.category === c.id)
      .sort((a, b) => a.position - b.position)
      .map((l) => ({
        slug: l.slug,
        name: l.name,
        mapsUrl: l.mapsUrl,
        cost: l.cost as LocationCost | null,
        bestTime: l.bestTime as BestTime | null,
        note: pick(l.note as Localized | null, locale),
        photo: l.photo as Photo | null,
      })),
  }));
}

/** WhatsApp text for the couple's favourites. */
export function favouritesMessage(intro: string, names: string[]): string {
  return `${intro}\n${names.map((n) => `• ${n}`).join("\n")}`;
}
