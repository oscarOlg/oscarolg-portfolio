import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "./client";
import { addPhoto, createGallery, deletePhoto, listAllPhotos } from "./galleries";
import {
  createLocation,
  deleteLocation,
  getLocation,
  insertMissingLocations,
  listLocations,
  listVisibleLocations,
  moveLocation,
  updateLocation,
} from "./locations";
import { addPhotoToSlot, getFeaturedPhotos, getSlotsForPhoto, listSlotPhotos, movePhotoInSlot, removePhotoFromSlot } from "./photos";
import { createTestDb } from "./testing";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(async () => close());

describe("locations", () => {
  it("seeds, edits, orders per category, links a photo, hides", async () => {
    const added = await insertMissingLocations(db, [
      { slug: "parque", category: "naturaleza", name: "Parque", mapsUrl: "https://maps.example/1", cost: "free", position: 0 },
      { slug: "jardin", category: "naturaleza", name: "Jardín", mapsUrl: "https://maps.example/2", position: 1 },
      { slug: "museo", category: "arquitectura", name: "Museo", mapsUrl: "https://maps.example/3", position: 0 },
    ]);
    expect(added).toHaveLength(3);
    expect(await insertMissingLocations(db, [{ slug: "parque", category: "x", name: "Otro", mapsUrl: "u" }])).toEqual([]);

    const nuevo = await createLocation(db, { slug: "rio", category: "naturaleza", name: "Río", mapsUrl: "https://maps.example/4" });
    expect(nuevo.position).toBe(2);
    await moveLocation(db, nuevo.id, "up");
    const nat = (await listLocations(db)).filter((l) => l.category === "naturaleza").map((l) => l.slug);
    expect(nat).toEqual(["parque", "rio", "jardin"]);

    const g = await createGallery(db, { slug: "loc", type: "collab", titleEs: "Loc" });
    const photo = await addPhoto(db, g.id, { cloudinaryId: "collab/loc/1", width: 2560, height: 1707, altEs: "Río al atardecer" });
    await updateLocation(db, nuevo.id, { photoId: photo.id, bestTime: "sunset", noteEs: "Llegar 1 h antes" });
    expect((await getLocation(db, nuevo.id))?.photo).toEqual({
      cloudinaryId: "collab/loc/1", width: 2560, height: 1707, altEs: "Río al atardecer", altEn: "",
    });

    await updateLocation(db, nuevo.id, { visible: false });
    expect((await listVisibleLocations(db)).map((l) => l.slug)).not.toContain("rio");

    await deletePhoto(db, photo.id); // photo gone → location keeps working without it
    expect((await getLocation(db, nuevo.id))?.photo).toBeNull();
    await deleteLocation(db, nuevo.id);
    expect(await getLocation(db, nuevo.id)).toBeNull();
  });
});

describe("slot management", () => {
  it("adds, replaces single-photo slots, reorders and removes", async () => {
    const g = await createGallery(db, { slug: "slots", type: "wedding", titleEs: "Slots" });
    const [a, b, c] = await Promise.all(
      ["a", "b", "c"].map((n, i) => addPhoto(db, g.id, { cloudinaryId: `wedding/slots/${n}`, width: 10 + i, height: 10, altEs: n })),
    );
    await addPhotoToSlot(db, "portfolio", a!.id);
    await addPhotoToSlot(db, "portfolio", b!.id);
    await addPhotoToSlot(db, "portfolio", a!.id); // already there: no duplicate
    await addPhotoToSlot(db, "portfolio", c!.id);
    expect((await listSlotPhotos(db, "portfolio")).map((p) => p.altEs)).toEqual(["a", "b", "c"]);

    await movePhotoInSlot(db, "portfolio", c!.id, "up");
    await removePhotoFromSlot(db, "portfolio", a!.id);
    expect((await getFeaturedPhotos(db, "portfolio")).map((p) => p.altEs)).toEqual(["c", "b"]);

    await addPhotoToSlot(db, "home-hero-mobile", a!.id);
    await addPhotoToSlot(db, "home-hero-mobile", b!.id); // single-photo slot: replaces
    expect((await listSlotPhotos(db, "home-hero-mobile")).map((p) => p.altEs)).toEqual(["b"]);
    expect((await getSlotsForPhoto(db, b!.id)).sort()).toEqual(["home-hero-mobile", "portfolio"]);

    const all = await listAllPhotos(db);
    expect(all.find((p) => p.id === a!.id)?.galleryTitle).toBe("Slots");
  });
});
