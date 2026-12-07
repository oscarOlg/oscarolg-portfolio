// One-time move of photos from Sanity to Cloudinary + Postgres (session 3, brief item 6).
// Run by scripts/import-sanity.ts from the "Database (migrate + seed)" workflow. Safe to repeat:
// photos already in the DB are skipped, slots Oscar already filled are left alone.
import {
  type Db,
  type GalleryType,
  type PhotoSlot,
  addPhoto,
  ensureGallery,
  getCampaignRow,
  getPhotoByCloudinaryId,
  listSlotPhotos,
  setCampaignImages,
  setSlotPhotos,
} from "@oscarolg/db";
import manifest from "@/content/sanity-import.json";
import { FIXTURES as CAMPAIGN_FIXTURES } from "./campaigns";
import { SLOT_FIXTURES } from "./featured-photos";

/** Uploads a remote image to Cloudinary under `publicId`; returns the stored size. */
export type Uploader = (publicId: string, sourceUrl: string) => Promise<{ width: number; height: number }>;

/** A Sanity `portfolioImage` document (archive). */
export type SanityImage = { id: string; title: string; category: string | null; url: string };

const SANITY_URL = /^https:\/\/cdn\.sanity\.io\/images\/[a-z0-9]+\/[a-z0-9_-]+\/([0-9a-f]{40})-\d+x\d+\.\w+$/;

/** Sanity's CDN resizes on request: max 2560 px, JPEG, quality 90 (Cloudinary free plan: ≤10 MB, ≤25 MP). */
export function sanityResizedUrl(url: string): string {
  return `${url}?w=2560&fit=max&fm=jpg&q=90`;
}

/** "https://cdn.sanity.io/…/<hash>-2048x1365.jpg" → "sanity/<hash>". Null if it isn't a Sanity image URL. */
export function sanityPublicId(url: string): string | null {
  const m = SANITY_URL.exec(url);
  return m ? `sanity/${m[1]}` : null;
}

export function galleryTypeForCategory(category: string | null): GalleryType {
  const c = (category ?? "").toLowerCase();
  if (/wedd|boda|engage|compromiso/.test(c)) return "wedding";
  if (/portrait|retrato|xv|famil|gradua|maternity|newborn|session|sesion/.test(c)) return "portrait";
  return "collab";
}

export type ImportSummary = {
  sitePhotos: { imported: number; skipped: number; failed: string[] };
  slotsFilled: PhotoSlot[];
  campaignsUpdated: string[];
  archive: { imported: number; skipped: number; failed: string[]; error?: string };
};

async function pool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) await fn(items[next++]!);
  }));
}

export async function runSanityImport(
  db: Db,
  deps: { upload: Uploader; fetchSanityImages: () => Promise<SanityImage[]>; log?: (msg: string) => void },
): Promise<ImportSummary> {
  const log = deps.log ?? (() => {});
  const summary: ImportSummary = {
    sitePhotos: { imported: 0, skipped: 0, failed: [] },
    slotsFilled: [],
    campaignsUpdated: [],
    archive: { imported: 0, skipped: 0, failed: [] },
  };

  // 1. The photos the site shows today (manifest), in one hidden gallery.
  const siteGallery = await ensureGallery(db, { slug: "sanity-sitio", type: "collab", titleEs: "Fotos del sitio (Sanity)" });
  await pool(manifest.photos, 4, async (p) => {
    if (await getPhotoByCloudinaryId(db, p.publicId)) {
      summary.sitePhotos.skipped++;
      return;
    }
    try {
      const size = await deps.upload(p.publicId, sanityResizedUrl(p.source));
      await addPhoto(db, siteGallery.id, { cloudinaryId: p.publicId, ...size, altEs: p.altEs, altEn: p.altEn });
      summary.sitePhotos.imported++;
      log(`site photo ${p.publicId}`);
    } catch (error) {
      summary.sitePhotos.failed.push(`${p.publicId}: ${(error as Error).message}`);
    }
  });

  // 2. Empty slots get the photos the site already shows there (Oscar's choices are never replaced).
  for (const [slot, fixtures] of Object.entries(SLOT_FIXTURES) as [PhotoSlot, typeof SLOT_FIXTURES[PhotoSlot]][]) {
    if ((await listSlotPhotos(db, slot)).length > 0) continue;
    const ids: string[] = [];
    for (const f of fixtures) {
      const row = await getPhotoByCloudinaryId(db, f.cloudinaryId);
      if (row) ids.push(row.id);
    }
    if (ids.length) {
      await setSlotPhotos(db, slot, ids);
      summary.slotsFilled.push(slot);
    }
  }

  // 3. Campaign rows seeded with Sanity URLs → the same photos in Cloudinary.
  for (const fixture of CAMPAIGN_FIXTURES) {
    const row = await getCampaignRow(db, fixture.slug);
    if (row && JSON.stringify(row.images).includes("cdn.sanity.io") && fixture.images) {
      await setCampaignImages(db, fixture.slug, fixture.images);
      summary.campaignsUpdated.push(fixture.slug);
    }
  }

  // 4. Archive: every other Sanity portfolio photo, in hidden galleries per category.
  let docs: SanityImage[] = [];
  try {
    docs = await deps.fetchSanityImages();
  } catch (error) {
    summary.archive.error = (error as Error).message;
  }
  const galleryByCategory = new Map<string, string>();
  for (const d of docs) {
    const key = d.category || "general";
    if (!galleryByCategory.has(key)) {
      const g = await ensureGallery(db, {
        slug: `sanity-${key.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "general"}`,
        type: galleryTypeForCategory(d.category),
        titleEs: `Sanity · ${key}`,
      });
      galleryByCategory.set(key, g.id);
    }
  }
  await pool(docs, 4, async (d) => {
    const publicId = sanityPublicId(d.url);
    if (!publicId) {
      summary.archive.failed.push(`${d.id}: unexpected URL`);
      return;
    }
    if (await getPhotoByCloudinaryId(db, publicId)) {
      summary.archive.skipped++;
      return;
    }
    try {
      const size = await deps.upload(publicId, sanityResizedUrl(d.url));
      await addPhoto(db, galleryByCategory.get(d.category || "general")!, { cloudinaryId: publicId, ...size, altEs: d.title ?? "" });
      summary.archive.imported++;
      log(`archive ${publicId}`);
    } catch (error) {
      summary.archive.failed.push(`${publicId}: ${(error as Error).message}`);
    }
  });

  return summary;
}
