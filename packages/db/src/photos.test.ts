import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "./client";
import { getFeaturedPhotos, setSlotPhotos } from "./photos";
import { galleries, photos } from "./schema";
import { createTestDb } from "./testing";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(async () => close());

describe("photo slots", () => {
  it("returns a slot's photos in slot order, across galleries", async () => {
    const [a, b] = await db
      .insert(galleries)
      .values([
        { slug: "boda-a", type: "wedding", titleEs: "Boda A" },
        { slug: "boda-b", type: "wedding", titleEs: "Boda B" },
      ])
      .returning();
    const [p1, p2, p3] = await db
      .insert(photos)
      .values([
        { galleryId: a!.id, cloudinaryId: "wedding/boda-a/1", width: 2560, height: 1707, altEs: "uno" },
        { galleryId: b!.id, cloudinaryId: "wedding/boda-b/1", width: 1707, height: 2560, altEs: "dos" },
        { galleryId: a!.id, cloudinaryId: "wedding/boda-a/2", width: 2560, height: 1707, altEs: "tres" },
      ])
      .returning();

    await setSlotPhotos(db, "home-gallery", [p2!.id, p3!.id, p1!.id]);
    await setSlotPhotos(db, "portfolio", [p1!.id]);
    expect((await getFeaturedPhotos(db, "home-gallery")).map((p) => p.altEs)).toEqual(["dos", "tres", "uno"]);
    expect(await getFeaturedPhotos(db, "portfolio")).toEqual([
      { cloudinaryId: "wedding/boda-a/1", width: 2560, height: 1707, altEs: "uno", altEn: "" },
    ]);

    // Saving again replaces the order; deleting a gallery removes its photos from every slot.
    await setSlotPhotos(db, "home-gallery", [p1!.id, p2!.id]);
    await db.delete(galleries).where(eq(galleries.id, b!.id));
    expect((await getFeaturedPhotos(db, "home-gallery")).map((p) => p.altEs)).toEqual(["uno"]);
    expect(await getFeaturedPhotos(db, "home-approach")).toEqual([]);
  });
});
