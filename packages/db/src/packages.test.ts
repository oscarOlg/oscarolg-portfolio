import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "./client";
import { insertMissingPackages, listPackages, listVisiblePackages } from "./packages";
import { createTestDb } from "./testing";

let db: Db;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(async () => close());

describe("packages", () => {
  it("lists visible packages per service in order, and seeding never overwrites", async () => {
    // Fake names and prices only.
    const added = await insertMissingPackages(db, [
      { service: "wedding", kind: "collection", slug: "b", nameEs: "B", position: 2, visible: true, hours: 8, highlighted: true },
      { service: "wedding", kind: "collection", slug: "a", nameEs: "A", position: 1, visible: true, priceMxn: 1 },
      { service: "wedding", kind: "extra", slug: "x", nameEs: "X", visible: true, noteEs: "nota" },
      { service: "wedding", kind: "collection", slug: "oculta", nameEs: "Oculta", visible: false },
      { service: "portrait", kind: "collection", slug: "a", nameEs: "Retrato", visible: true },
    ]);
    expect(added).toHaveLength(5);

    const visible = await listVisiblePackages(db, "wedding");
    expect(visible.map((p) => `${p.kind}:${p.slug}`)).toEqual(["collection:a", "collection:b", "extra:x"]);
    expect(await listPackages(db, "wedding")).toHaveLength(4);

    expect(await insertMissingPackages(db, [{ service: "wedding", kind: "collection", slug: "a", nameEs: "Cambiado" }])).toEqual([]);
    expect((await listVisiblePackages(db, "wedding"))[0]?.nameEs).toBe("A");
  });
});
