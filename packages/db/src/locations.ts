import { and, asc, eq, max } from "drizzle-orm";
import type { Db } from "./client";
import { type Location, type NewLocation, type PhotoRef, locations, photos } from "./schema";

export type LocationWithPhoto = Location & { photo: PhotoRef | null };

const photoRef = {
  cloudinaryId: photos.cloudinaryId,
  width: photos.width,
  height: photos.height,
  altEs: photos.altEs,
  altEn: photos.altEn,
};

async function withPhotos(db: Db, onlyVisible: boolean): Promise<LocationWithPhoto[]> {
  const rows = await db
    .select({ location: locations, photo: photoRef })
    .from(locations)
    .leftJoin(photos, eq(locations.photoId, photos.id))
    .where(onlyVisible ? eq(locations.visible, true) : undefined)
    .orderBy(asc(locations.category), asc(locations.position), asc(locations.name));
  return rows.map((r) => ({ ...r.location, photo: r.photo?.cloudinaryId ? (r.photo as PhotoRef) : null }));
}

/** For /locaciones: visible places with their photo, grouped later by category. */
export const listVisibleLocations = (db: Db) => withPhotos(db, true);
/** For /admin: every place, hidden ones too. */
export const listLocations = (db: Db) => withPhotos(db, false);

export async function getLocation(db: Db, id: string): Promise<LocationWithPhoto | null> {
  const rows = await db
    .select({ location: locations, photo: photoRef })
    .from(locations)
    .leftJoin(photos, eq(locations.photoId, photos.id))
    .where(eq(locations.id, id))
    .limit(1);
  const r = rows[0];
  return r ? { ...r.location, photo: r.photo?.cloudinaryId ? (r.photo as PhotoRef) : null } : null;
}

export type LocationChanges = Partial<
  Pick<Location, "slug" | "category" | "name" | "mapsUrl" | "cost" | "bestTime" | "noteEs" | "noteEn" | "photoId" | "visible">
>;

export async function updateLocation(db: Db, id: string, changes: LocationChanges): Promise<void> {
  await db.update(locations).set(changes).where(eq(locations.id, id));
}

/** New place at the end of its category. */
export async function createLocation(
  db: Db,
  values: Pick<NewLocation, "slug" | "category" | "name" | "mapsUrl">,
): Promise<Location> {
  const [last] = await db
    .select({ position: max(locations.position) })
    .from(locations)
    .where(eq(locations.category, values.category));
  const [row] = await db
    .insert(locations)
    .values({ ...values, position: (last?.position ?? -1) + 1 })
    .returning();
  if (!row) throw new Error("Insert returned no row");
  return row;
}

export async function deleteLocation(db: Db, id: string): Promise<void> {
  await db.delete(locations).where(eq(locations.id, id));
}

/** Moves a place one step within its category and renumbers 0..n-1. */
export async function moveLocation(db: Db, id: string, direction: "up" | "down"): Promise<void> {
  await db.transaction(async (tx) => {
    const [target] = await tx.select().from(locations).where(eq(locations.id, id)).limit(1);
    if (!target) return;
    const list = await tx
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.category, target.category))
      .orderBy(asc(locations.position), asc(locations.name));
    const i = list.findIndex((l) => l.id === id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    for (const [position, l] of list.entries()) {
      await tx.update(locations).set({ position }).where(and(eq(locations.id, l.id)));
    }
  });
}

/** Seed: inserts places whose slug isn't in the DB yet. Never overwrites edits. */
export async function insertMissingLocations(db: Db, values: NewLocation[]): Promise<string[]> {
  if (!values.length) return [];
  const rows = await db
    .insert(locations)
    .values(values)
    .onConflictDoNothing({ target: locations.slug })
    .returning({ slug: locations.slug });
  return rows.map((r) => r.slug);
}
