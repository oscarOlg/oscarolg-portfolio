/**
 * Photo locations for /locaciones.
 * Source of truth: the `locations` table (edited in /admin/locaciones). Category names and
 * descriptions stay in src/content/locations.json. The JSON's places are the fallback when the DB
 * is unreachable or has no places yet, and the seed (`pnpm --filter photo db:seed`) copies them in.
 */
import {
  DatabaseNotConfiguredError,
  type NewLocation,
  getDb,
  listVisibleLocations,
} from "@oscarolg/db";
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

/** Category ids and Spanish names (for the admin's category picker). */
export const LOCATION_CATEGORIES = data.categories.map((c) => ({ id: c.id, name: c.name.es }));

/** The fixture places as `locations` rows (for the seed). */
export function locationSeedRows(): NewLocation[] {
  return data.locations.map((l) => {
    const note = l.note as Localized | null;
    return {
      slug: l.slug,
      category: l.category,
      name: l.name,
      mapsUrl: l.mapsUrl,
      cost: l.cost as LocationCost | null,
      bestTime: l.bestTime as BestTime | null,
      noteEs: note?.es ?? null,
      noteEn: note?.en ?? null,
      visible: true,
      position: l.position,
    };
  });
}

type Place = Omit<PhotoLocation, "note"> & { category: string; position: number; note: Localized | null };

async function places(): Promise<Place[]> {
  try {
    const rows = await listVisibleLocations(getDb());
    if (rows.length > 0) {
      return rows.map((r) => ({
        slug: r.slug,
        name: r.name,
        mapsUrl: r.mapsUrl,
        cost: r.cost,
        bestTime: r.bestTime,
        note: r.noteEs ? { es: r.noteEs, en: r.noteEn ?? undefined } : null,
        photo: r.photo,
        category: r.category,
        position: r.position,
      }));
    }
  } catch (error) {
    if (!(error instanceof DatabaseNotConfiguredError)) {
      console.error("[locations] database read failed, using fixture", { name: (error as Error)?.name });
    }
  }
  return data.locations.map((l) => ({
    slug: l.slug,
    name: l.name,
    mapsUrl: l.mapsUrl,
    cost: l.cost as LocationCost | null,
    bestTime: l.bestTime as BestTime | null,
    note: l.note as Localized | null,
    photo: l.photo as Photo | null,
    category: l.category,
    position: l.position,
  }));
}

export async function getLocationCategories(locale: Locale): Promise<LocationCategory[]> {
  const all = await places();
  return data.categories.map((c) => ({
    id: c.id,
    name: pick(c.name, locale)!,
    short: pick(c.short, locale)!,
    description: pick(c.description, locale)!,
    locations: all
      .filter((l) => l.category === c.id)
      .sort((a, b) => a.position - b.position)
      .map((l) => ({
        slug: l.slug,
        name: l.name,
        mapsUrl: l.mapsUrl,
        cost: l.cost,
        bestTime: l.bestTime,
        note: pick(l.note, locale),
        photo: l.photo,
      })),
  }));
}

/** WhatsApp text for the couple's favourites. */
export function favouritesMessage(intro: string, names: string[]): string {
  return `${intro}\n${names.map((n) => `• ${n}`).join("\n")}`;
}
