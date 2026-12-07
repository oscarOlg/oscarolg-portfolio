import { and, asc, count, desc, eq, inArray, max } from "drizzle-orm";
import type { Db } from "./client";
import { type Gallery, type GalleryType, type Photo, galleries, photos } from "./schema";

export type NewGalleryInput = { slug: string; type: GalleryType; titleEs: string };
export type GalleryChanges = Partial<
  Pick<
    Gallery,
    "slug" | "type" | "titleEs" | "titleEn" | "descriptionEs" | "descriptionEn" | "venue" | "date" | "published"
  >
>;
export type GalleryWithPhotos = Gallery & { photos: Photo[]; cover: Photo | null };

export async function createGallery(db: Db, values: NewGalleryInput): Promise<Gallery> {
  const [row] = await db.insert(galleries).values({ ...values, published: false }).returning();
  if (!row) throw new Error("Insert returned no row");
  return row;
}

export async function updateGallery(db: Db, id: string, changes: GalleryChanges): Promise<void> {
  await db.update(galleries).set(changes).where(eq(galleries.id, id));
}

/** All galleries for /admin, newest first, with photo counts. */
export async function listGalleries(db: Db): Promise<(Gallery & { photoCount: number })[]> {
  const rows = await db.select().from(galleries).orderBy(desc(galleries.createdAt));
  if (!rows.length) return [];
  const counts = await db
    .select({ galleryId: photos.galleryId, n: count() })
    .from(photos)
    .where(inArray(photos.galleryId, rows.map((r) => r.id)))
    .groupBy(photos.galleryId);
  const byGallery = new Map(counts.map((c) => [c.galleryId, c.n]));
  return rows.map((r) => ({ ...r, photoCount: byGallery.get(r.id) ?? 0 }));
}

async function withPhotos(db: Db, gallery: Gallery | undefined): Promise<GalleryWithPhotos | null> {
  if (!gallery) return null;
  const list = await db.select().from(photos).where(eq(photos.galleryId, gallery.id)).orderBy(asc(photos.position));
  const cover = list.find((p) => p.id === gallery.coverPhotoId) ?? list[0] ?? null;
  return { ...gallery, photos: list, cover };
}

export async function getGallery(db: Db, id: string): Promise<GalleryWithPhotos | null> {
  const [row] = await db.select().from(galleries).where(eq(galleries.id, id)).limit(1);
  return withPhotos(db, row);
}

/** For public pages: only published galleries. */
export async function getPublishedGallery(db: Db, slug: string): Promise<GalleryWithPhotos | null> {
  const [row] = await db
    .select()
    .from(galleries)
    .where(and(eq(galleries.slug, slug), eq(galleries.published, true)))
    .limit(1);
  return withPhotos(db, row);
}

/** For public listing pages: published galleries of a type, in admin order, each with its cover. */
export async function listPublishedGalleries(db: Db, type?: GalleryType): Promise<GalleryWithPhotos[]> {
  const rows = await db
    .select()
    .from(galleries)
    .where(type ? and(eq(galleries.published, true), eq(galleries.type, type)) : eq(galleries.published, true))
    .orderBy(asc(galleries.position), desc(galleries.date));
  const result = await Promise.all(rows.map((r) => withPhotos(db, r)));
  return result.filter((g): g is GalleryWithPhotos => g !== null);
}

/** Adds an uploaded photo at the end of its gallery. Uploading the same file twice keeps one row. */
export async function addPhoto(
  db: Db,
  galleryId: string,
  photo: { cloudinaryId: string; width: number; height: number; altEs?: string; altEn?: string },
): Promise<Photo> {
  const [last] = await db
    .select({ position: max(photos.position) })
    .from(photos)
    .where(eq(photos.galleryId, galleryId));
  const position = (last?.position ?? -1) + 1;
  const [row] = await db
    .insert(photos)
    .values({ galleryId, position, ...photo })
    .onConflictDoUpdate({ target: photos.cloudinaryId, set: { width: photo.width, height: photo.height } })
    .returning();
  if (!row) throw new Error("Insert returned no row");
  return row;
}

export async function getPhoto(db: Db, id: string): Promise<Photo | null> {
  const [row] = await db.select().from(photos).where(eq(photos.id, id)).limit(1);
  return row ?? null;
}

export async function updatePhoto(db: Db, id: string, changes: { altEs?: string; altEn?: string }): Promise<void> {
  await db.update(photos).set(changes).where(eq(photos.id, id));
}

/** Deletes the row and returns it, so the caller can also delete the file in Cloudinary. */
export async function deletePhoto(db: Db, id: string): Promise<Photo | null> {
  const [row] = await db.delete(photos).where(eq(photos.id, id)).returning();
  return row ?? null;
}

export async function setGalleryCover(db: Db, galleryId: string, photoId: string): Promise<void> {
  await db.update(galleries).set({ coverPhotoId: photoId }).where(eq(galleries.id, galleryId));
}

/** Moves a photo one place up or down in its gallery and renumbers 0..n-1. */
export async function movePhoto(db: Db, id: string, direction: "up" | "down"): Promise<void> {
  await db.transaction(async (tx) => {
    const [target] = await tx.select().from(photos).where(eq(photos.id, id)).limit(1);
    if (!target) return;
    const list = await tx
      .select({ id: photos.id })
      .from(photos)
      .where(eq(photos.galleryId, target.galleryId))
      .orderBy(asc(photos.position), asc(photos.createdAt));
    const i = list.findIndex((p) => p.id === id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    for (const [position, p] of list.entries()) {
      await tx.update(photos).set({ position }).where(eq(photos.id, p.id));
    }
  });
}

/**
 * Puts the given photos (by Cloudinary id) at the end of their gallery in exactly this order.
 * Used after a batch upload: files finish in random order, but should follow the file names
 * (Lightroom's export order).
 */
export async function placePhotosAtEnd(db: Db, galleryId: string, cloudinaryIds: string[]): Promise<void> {
  await db.transaction(async (tx) => {
    const list = await tx
      .select({ id: photos.id, cloudinaryId: photos.cloudinaryId })
      .from(photos)
      .where(eq(photos.galleryId, galleryId))
      .orderBy(asc(photos.position), asc(photos.createdAt));
    const batch = new Set(cloudinaryIds);
    const rest = list.filter((p) => !batch.has(p.cloudinaryId));
    const placed = cloudinaryIds
      .map((cid) => list.find((p) => p.cloudinaryId === cid))
      .filter((p): p is { id: string; cloudinaryId: string } => p !== undefined);
    for (const [position, p] of [...rest, ...placed].entries()) {
      await tx.update(photos).set({ position }).where(eq(photos.id, p.id));
    }
  });
}

/** Every uploaded photo with its gallery name, newest galleries first (for photo pickers). */
export async function listAllPhotos(db: Db): Promise<(Photo & { galleryTitle: string })[]> {
  const rows = await db
    .select({ photo: photos, galleryTitle: galleries.titleEs })
    .from(photos)
    .innerJoin(galleries, eq(photos.galleryId, galleries.id))
    .orderBy(desc(galleries.createdAt), asc(photos.position));
  return rows.map((r) => ({ ...r.photo, galleryTitle: r.galleryTitle }));
}

export async function getPhotoByCloudinaryId(db: Db, cloudinaryId: string): Promise<Photo | null> {
  const [row] = await db.select().from(photos).where(eq(photos.cloudinaryId, cloudinaryId)).limit(1);
  return row ?? null;
}

/** The gallery with this slug, created (unpublished) if it doesn't exist yet. */
export async function ensureGallery(db: Db, values: NewGalleryInput): Promise<Gallery> {
  const [existing] = await db.select().from(galleries).where(eq(galleries.slug, values.slug)).limit(1);
  return existing ?? createGallery(db, values);
}
