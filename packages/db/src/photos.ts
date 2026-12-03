import { asc, eq } from "drizzle-orm";
import type { Db } from "./client";
import { type PhotoRef, type PhotoSlot, photoPlacements, photos } from "./schema";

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
  await db.transaction(async (tx) => {
    await tx.delete(photoPlacements).where(eq(photoPlacements.slot, slot));
    if (photoIds.length) {
      await tx.insert(photoPlacements).values(photoIds.map((photoId, position) => ({ photoId, slot, position })));
    }
  });
}
