// @vitest-environment node
import {
  type Db,
  addPhoto,
  createCampaign,
  createGallery,
  getCampaignRow,
  listGalleries,
  listSlotPhotos,
  setSlotPhotos,
} from "@oscarolg/db";
import { createTestDb } from "@oscarolg/db/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import manifest from "@/content/sanity-import.json";
import { FIXTURES } from "./campaigns";
import { galleryTypeForCategory, runSanityImport, sanityPublicId, sanityResizedUrl, type SanityImage } from "./sanity-import";

const HASH = (n: number) => n.toString(16).padStart(40, "a");
const sanityUrl = (hash: string) => `https://cdn.sanity.io/images/qmeztasz/production/${hash}-6000x4000.jpg`;

let db: Db;
let close: () => Promise<void>;
const uploads: string[] = [];
const upload = async (publicId: string, url: string) => {
  uploads.push(`${publicId} <- ${url}`);
  return { width: 2560, height: 1707 };
};

beforeAll(async () => {
  ({ db, close } = await createTestDb());
  // Production today: campaigns were seeded while the fixture still had Sanity URLs.
  for (const f of FIXTURES) {
    await createCampaign(db, {
      ...f,
      startsAt: null,
      endsAt: null,
      images: { hero: { cloudinaryId: sanityUrl(HASH(1)), width: 1, height: 1, altEs: "", altEn: "" }, gallery: [] },
    });
  }
  // Oscar already picked his own home gallery.
  const g = await createGallery(db, { slug: "mia", type: "wedding", titleEs: "Mía" });
  const own = await addPhoto(db, g.id, { cloudinaryId: "wedding/mia/1", width: 1, height: 1 });
  await setSlotPhotos(db, "home-gallery", [own.id]);
});
afterAll(async () => close());

describe("helpers", () => {
  it("maps Sanity URLs to Cloudinary ids and resized sources", () => {
    expect(sanityPublicId(sanityUrl("0b9a06ae684cf1533efefac01b66f74612356579"))).toBe("sanity/0b9a06ae684cf1533efefac01b66f74612356579");
    expect(sanityPublicId("https://example.com/x.jpg")).toBeNull();
    expect(sanityResizedUrl("https://cdn.sanity.io/x.jpg")).toBe("https://cdn.sanity.io/x.jpg?w=2560&fit=max&fm=jpg&q=90");
    expect(galleryTypeForCategory("weddings")).toBe("wedding");
    expect(galleryTypeForCategory("portraits")).toBe("portrait");
    expect(galleryTypeForCategory(null)).toBe("collab");
  });
});

// Each test builds Postgres in memory (PGlite) and runs ~40 imports: slow when turbo runs every
// task in parallel, so these get a longer limit than Vitest's 5 s default.
describe("runSanityImport", { timeout: 30_000 }, () => {
  const sitePhoto = manifest.photos[0]!;
  const archive: SanityImage[] = [
    { id: "a1", title: "Boda en jardín", category: "weddings", url: sitePhoto.source }, // already a site photo
    { id: "a2", title: "Retrato", category: "portraits", url: sanityUrl(HASH(2)) },
    { id: "a3", title: "Boda 2", category: "weddings", url: sanityUrl(HASH(3)) },
  ];

  it("imports site photos, fills empty slots, fixes campaigns, archives the rest", async () => {
    const summary = await runSanityImport(db, { upload, fetchSanityImages: async () => archive });

    expect(summary.sitePhotos).toEqual({ imported: manifest.photos.length, skipped: 0, failed: [] });
    expect(uploads.every((u) => u.includes("?w=2560&fit=max&fm=jpg&q=90"))).toBe(true);

    expect(summary.slotsFilled).not.toContain("home-gallery"); // Oscar's choice kept
    expect((await listSlotPhotos(db, "home-gallery")).map((p) => p.cloudinaryId)).toEqual(["wedding/mia/1"]);
    expect(summary.slotsFilled).toEqual(expect.arrayContaining(["home-hero-mobile", "portfolio", "weddings-strip"]));
    expect((await listSlotPhotos(db, "portfolio")).every((p) => p.cloudinaryId.startsWith("sanity/"))).toBe(true);

    expect(summary.campaignsUpdated.sort()).toEqual(FIXTURES.map((f) => f.slug).sort());
    const giveaway = await getCampaignRow(db, "engagement-giveaway");
    expect(JSON.stringify(giveaway?.images)).not.toContain("cdn.sanity.io");
    expect(giveaway?.images.hero?.cloudinaryId).toMatch(/^sanity\//);

    expect(summary.archive).toEqual({ imported: 2, skipped: 1, failed: [] });
    const titles = (await listGalleries(db)).map((g) => `${g.titleEs}:${g.published}`);
    expect(titles).toEqual(expect.arrayContaining(["Fotos del sitio (Sanity):false", "Sanity · weddings:false", "Sanity · portraits:false"]));
  });

  it("does nothing the second time", async () => {
    uploads.length = 0;
    const again = await runSanityImport(db, { upload, fetchSanityImages: async () => archive });
    expect(uploads).toEqual([]);
    expect(again.sitePhotos.imported).toBe(0);
    expect(again.archive).toEqual({ imported: 0, skipped: 3, failed: [] });
    expect(again.slotsFilled).toEqual([]);
    expect(again.campaignsUpdated).toEqual([]);
  });

  it("keeps going when Sanity can't be read or an upload fails", async () => {
    const { db: fresh, close: closeFresh } = await createTestDb();
    let n = 0;
    const flaky = async (publicId: string, url: string) => {
      if (n++ === 0) throw new Error("Cloudinary 500");
      return upload(publicId, url);
    };
    const s = await runSanityImport(fresh, {
      upload: flaky,
      fetchSanityImages: async () => {
        throw new Error("Sanity 401");
      },
    });
    expect(s.sitePhotos.failed).toHaveLength(1);
    expect(s.sitePhotos.imported).toBe(manifest.photos.length - 1);
    expect(s.archive.error).toBe("Sanity 401");
    await closeFresh();
  });
});
