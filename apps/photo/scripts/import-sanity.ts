// Moves the site's photos from Sanity to Cloudinary and records them in Postgres (one-time, repeatable).
// Run from GitHub → Actions → "Database (migrate + seed)" with "Import Sanity photos" ticked.
// Needs: DATABASE_URL, NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
// Optional: SANITY_API_TOKEN (only if the Sanity dataset isn't public; without it the archive is skipped).
import { getDb } from "@oscarolg/db";
import { signParams } from "../src/lib/cloudinary-sign";
import { runSanityImport, type SanityImage, type Uploader } from "../src/lib/sanity-import";

const env = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}`);
  return v;
};
const cloud = env("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME");
const apiKey = env("CLOUDINARY_API_KEY");
const apiSecret = env("CLOUDINARY_API_SECRET");
const SANITY_PROJECT = process.env.SANITY_PROJECT_ID || "qmeztasz";
const SANITY_DATASET = process.env.SANITY_DATASET || "production";

/** Cloudinary fetches the remote URL itself; nothing is downloaded here. Existing ids are kept. */
const upload: Uploader = async (publicId, sourceUrl) => {
  const params = {
    public_id: publicId,
    asset_folder: publicId.split("/").slice(0, -1).join("/"),
    overwrite: "false",
    timestamp: Math.floor(Date.now() / 1000),
  };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    file: sourceUrl,
    api_key: apiKey,
    signature: signParams(params, apiSecret),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body });
  const json = (await res.json()) as { width?: number; height?: number; error?: { message?: string } };
  if (!res.ok || !json.width || !json.height) throw new Error(json.error?.message ?? `Cloudinary ${res.status}`);
  return { width: json.width, height: json.height };
};

const fetchSanityImages = async (): Promise<SanityImage[]> => {
  const query = `*[_type == "portfolioImage" && defined(image.asset)] | order(category asc, displayOrder asc) {
    "id": _id, title, category, "url": image.asset->url
  }`;
  const token = process.env.SANITY_API_TOKEN;
  const host = token ? "api.sanity.io" : "apicdn.sanity.io";
  const url = `https://${SANITY_PROJECT}.${host}/v2024-03-01/data/query/${SANITY_DATASET}?query=${encodeURIComponent(query)}`;
  const res = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);
  if (!res.ok) throw new Error(`Sanity ${res.status}${token ? "" : " (set SANITY_API_TOKEN if the dataset is private)"}`);
  const json = (await res.json()) as { result: SanityImage[] };
  return json.result.filter((d) => d.url);
};

const summary = await runSanityImport(getDb(), { upload, fetchSanityImages, log: (m) => console.log(m) });
const s = summary.sitePhotos;
const a = summary.archive;
console.log(`\nSite photos: ${s.imported} imported, ${s.skipped} already there, ${s.failed.length} failed`);
console.log(`Slots filled: ${summary.slotsFilled.join(", ") || "none (already set)"}`);
console.log(`Campaigns updated: ${summary.campaignsUpdated.join(", ") || "none"}`);
console.log(`Archive: ${a.imported} imported, ${a.skipped} already there, ${a.failed.length} failed${a.error ? ` (skipped: ${a.error})` : ""}`);
for (const f of [...s.failed, ...a.failed]) console.log(`  ✗ ${f}`);
// The site needs every site photo; archive problems are only reported.
process.exit(s.failed.length ? 1 : 0);
