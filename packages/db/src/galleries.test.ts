import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "./client";
import {
  addPhoto,
  createGallery,
  deletePhoto,
  getGallery,
  getPublishedGallery,
  listGalleries,
  listPublishedGalleries,
  movePhoto,
  placePhotosAtEnd,
  setGalleryCover,
  updateGallery,
  updatePhoto,
} from "./galleries";
import { createTestDb } from "./testing";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(async () => close());

describe("galleries", () => {
  it("creates a gallery, adds photos in order, reorders, sets cover, publishes", async () => {
    const g = await createGallery(db, { slug: "ana-luis", type: "wedding", titleEs: "Ana & Luis" });
    expect(g.published).toBe(false);

    const p1 = await addPhoto(db, g.id, { cloudinaryId: "wedding/ana-luis/1", width: 2560, height: 1707 });
    const p2 = await addPhoto(db, g.id, { cloudinaryId: "wedding/ana-luis/2", width: 1707, height: 2560 });
    const p3 = await addPhoto(db, g.id, { cloudinaryId: "wedding/ana-luis/3", width: 2560, height: 1707 });
    expect([p1.position, p2.position, p3.position]).toEqual([0, 1, 2]);

    // Re-uploading the same file keeps one row.
    const again = await addPhoto(db, g.id, { cloudinaryId: "wedding/ana-luis/1", width: 2560, height: 1707 });
    expect(again.id).toBe(p1.id);

    await movePhoto(db, p3.id, "up");
    let full = (await getGallery(db, g.id))!;
    expect(full.photos.map((p) => p.cloudinaryId)).toEqual(["wedding/ana-luis/1", "wedding/ana-luis/3", "wedding/ana-luis/2"]);
    expect(full.cover?.id).toBe(p1.id); // first photo until one is chosen

    await setGalleryCover(db, g.id, p2.id);
    await updatePhoto(db, p2.id, { altEs: "Primer baile" });
    full = (await getGallery(db, g.id))!;
    expect(full.cover).toMatchObject({ id: p2.id, altEs: "Primer baile" });

    expect(await getPublishedGallery(db, "ana-luis")).toBeNull(); // not published yet
    await updateGallery(db, g.id, { published: true, venue: "Quinta de prueba" });
    expect((await getPublishedGallery(db, "ana-luis"))?.photos).toHaveLength(3);
    expect((await listPublishedGalleries(db, "wedding")).map((x) => x.slug)).toEqual(["ana-luis"]);
    expect(await listPublishedGalleries(db, "portrait")).toEqual([]);

    const listed = await listGalleries(db);
    expect(listed.find((x) => x.id === g.id)?.photoCount).toBe(3);

    // Deleting the cover photo returns it and clears the cover (FK set null).
    const deleted = await deletePhoto(db, p2.id);
    expect(deleted?.cloudinaryId).toBe("wedding/ana-luis/2");
    full = (await getGallery(db, g.id))!;
    expect(full.coverPhotoId).toBeNull();
    expect(full.photos).toHaveLength(2);
  });

  it("orders a finished upload batch by file name, after the existing photos", async () => {
    const g = await createGallery(db, { slug: "orden", type: "portrait", titleEs: "Orden" });
    await addPhoto(db, g.id, { cloudinaryId: "portrait/orden/old", width: 1, height: 1 });
    // Upload finished in the order c, a, b…
    for (const n of ["c", "a", "b"]) await addPhoto(db, g.id, { cloudinaryId: `portrait/orden/${n}`, width: 1, height: 1 });
    await placePhotosAtEnd(db, g.id, ["portrait/orden/a", "portrait/orden/b", "portrait/orden/c"]);
    const full = (await getGallery(db, g.id))!;
    expect(full.photos.map((p) => p.cloudinaryId.split("/").pop())).toEqual(["old", "a", "b", "c"]);
    expect(full.photos.map((p) => p.position)).toEqual([0, 1, 2, 3]);
  });
});
