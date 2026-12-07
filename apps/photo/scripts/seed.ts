// Copies the JSON fixtures into an empty database: campaigns (src/content/campaigns) and the
// wedding collections/extras (src/content/wedding-offer.json, WITHOUT prices: set them in /admin)
// and photo locations (src/content/locations.json).
// Existing slugs are left alone, so it never overwrites edits made in /admin.
// Run: DATABASE_URL=… pnpm --filter photo db:seed
import { campaigns, getDb, insertMissingLocations, insertMissingPackages } from "@oscarolg/db";
import { FIXTURES } from "../src/lib/campaigns";
import { locationSeedRows } from "../src/lib/locations";
import { weddingOfferSeedRows } from "../src/lib/wedding-offer";

const db = getDb();
for (const f of FIXTURES) {
  const inserted = await db
    .insert(campaigns)
    .values({
      ...f,
      startsAt: f.startsAt ? new Date(f.startsAt) : null,
      endsAt: f.endsAt ? new Date(f.endsAt) : null,
    })
    .onConflictDoNothing({ target: campaigns.slug })
    .returning({ slug: campaigns.slug });
  console.log(inserted.length ? `added ${f.slug}` : `skipped ${f.slug} (already in the database)`);
}
const added = await insertMissingPackages(db, weddingOfferSeedRows());
console.log(`wedding packages added: ${added.length ? added.join(", ") : "none (already in the database)"}`);
const places = await insertMissingLocations(db, locationSeedRows());
console.log(`locations added: ${places.length ? places.length : "none (already in the database)"}`);
process.exit(0);
