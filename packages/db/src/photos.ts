import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { Db } from "./client";
import { type Photo, type PhotoRef, type PhotoSlot, photoPlacements, photos } from "./schema";

/** Photos placed in a slot (e.g. "home-gallery"), in their slot order, ready for next/image. */
export async function getFeaturedPhotos(db: Db, slot: PhotoSlot): Promise<PhotoRef[]> {
  return db
    .select({
      cloudinaryId: photos.cloudinaryId,
      width: photos.width,
      height: photos.height,
      altEs: photos.altEs,
      altEn: photos.altEn,
    })
    .from(photoPlacements)
    .innerJoin(photos, eq(photoPlacements.photoId, photos.id))
    .where(eq(photoPlacements.slot, slot))
    .orderBy(asc(photoPlacements.position));
}

/** Replaces a slot's photos with `photoIds`, in that order (what the admin saves). */
export async function setSlotPhotos(db: Db, slot: PhotoSlot, photoIds: string[]): Promise<void> {
  // Two statements, no transaction (Neon's HTTP driver has none). Upsert first, then drop the rest,
  // so the slot is never empty in between and a failure leaves the old photos in place.
  if (photoIds.length) {
    await db
      .insert(photoPlacements)
      .values(photoIds.map((photoId, position) => ({ photoId, slot, position })))
      .onConflictDoUpdate({ target: [photoPlacements.slot, photoPlacements.photoId], set: { position: sql`excluded.position` } });
  }
  await db
    .delete(photoPlacements)
    .where(
      photoIds.length
        ? and(eq(photoPlacements.slot, slot), notInArray(photoPlacements.photoId, photoIds))
        : eq(photoPlacements.slot, slot),
    );
}

// ---- Managing slots from /admin ------------------------------------------------------------

/** Slots that show a single photo: adding a new one replaces the old one. */
export const SINGLE_PHOTO_SLOTS: PhotoSlot[] = [
  "home-hero-mobile",
  "home-hero-desktop",
  "home-approach",
  "weddings-hero-mobile",
  "weddings-hero-desktop",
];

/** The slots a photo appears in. */
export async function getSlotsForPhoto(db: Db, photoId: string): Promise<PhotoSlot[]> {
  const rows = await db.select({ slot: photoPlacements.slot }).from(photoPlacements).where(eq(photoPlacements.photoId, photoId));
  return rows.map((r) => r.slot);
}

/** Full photo rows of a slot, in order (for the admin, which needs ids). */
export async function listSlotPhotos(db: Db, slot: PhotoSlot): Promise<Photo[]> {
  const rows = await db
    .select({ photo: photos })
    .from(photoPlacements)
    .innerJoin(photos, eq(photoPlacements.photoId, photos.id))
    .where(eq(photoPlacements.slot, slot))
    .orderBy(asc(photoPlacements.position));
  return rows.map((r) => r.photo);
}

/** Shows a photo in a slot (at the end). Single-photo slots are replaced instead. */
export async function addPhotoToSlot(db: Db, slot: PhotoSlot, photoId: string): Promise<void> {
  const current = (await listSlotPhotos(db, slot)).map((p) => p.id);
  if (current.includes(photoId)) return;
  await setSlotPhotos(db, slot, SINGLE_PHOTO_SLOTS.includes(slot) ? [photoId] : [...current, photoId]);
}

export async function removePhotoFromSlot(db: Db, slot: PhotoSlot, photoId: string): Promise<void> {
  const current = (await listSlotPhotos(db, slot)).map((p) => p.id);
  await setSlotPhotos(db, slot, current.filter((id) => id !== photoId));
}

export async function movePhotoInSlot(db: Db, slot: PhotoSlot, photoId: string, direction: "up" | "down"): Promise<void> {
  const ids = (await listSlotPhotos(db, slot)).map((p) => p.id);
  const i = ids.indexOf(photoId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  await setSlotPhotos(db, slot, ids);
}

/** Slots for many photos at once (one query), e.g. every photo card on a gallery page. */
export async function getSlotsForPhotos(db: Db, photoIds: string[]): Promise<Map<string, PhotoSlot[]>> {
  const map = new Map<string, PhotoSlot[]>();
  if (!photoIds.length) return map;
  const rows = await db
    .select({ photoId: photoPlacements.photoId, slot: photoPlacements.slot })
    .from(photoPlacements)
    .where(inArray(photoPlacements.photoId, photoIds));
  for (const r of rows) map.set(r.photoId, [...(map.get(r.photoId) ?? []), r.slot]);
  return map;
}
