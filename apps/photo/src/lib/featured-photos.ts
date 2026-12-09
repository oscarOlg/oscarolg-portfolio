/**
 * Photos chosen in the admin for a page slot ("Mostrar en: Inicio / Portafolio").
 * DB first; if there's no DB, it fails, or the slot is still empty, the fixtures in
 * src/content/home.json are used, so pages always have photos.
 */
import { DatabaseNotConfiguredError, getDb, getFeaturedPhotos, type PhotoSlot } from "@oscarolg/db";
import home from "@/content/home.json";
import portfolio from "@/content/portfolio.json";
import offer from "@/content/wedding-offer.json";
import type { Photo } from "./photos";

/** Each slot's built-in photos (also used by scripts/import-sanity.ts to fill empty slots). */
export const SLOT_FIXTURES: Record<PhotoSlot, Photo[]> = {
  "home-hero-mobile": [home.hero.mobile],
  "home-hero-desktop": [home.hero.desktop],
  "home-gallery": home.gallery,
  "home-approach": [home.approach],
  portfolio: portfolio.photos,
  "weddings-hero-mobile": [offer.hero.mobile],
  "weddings-hero-desktop": [offer.hero.desktop],
  "weddings-strip": offer.strip,
};

export async function getSlotPhotos(slot: PhotoSlot): Promise<Photo[]> {
  try {
    const photos = await getFeaturedPhotos(getDb(), slot);
    if (photos.length > 0) return photos;
  } catch (error) {
    if (!(error instanceof DatabaseNotConfiguredError)) {
      console.error("[photos] database read failed, using fixtures", { slot, name: (error as Error)?.name });
    }
  }
  return SLOT_FIXTURES[slot];
}
