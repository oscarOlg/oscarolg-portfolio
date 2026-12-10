// Copies the JSON fixtures into an empty database: campaigns (src/content/campaigns) and the
// wedding collections/extras (src/content/wedding-offer.json, WITHOUT prices: set them in /admin)
// and photo locations (src/content/locations.json).
// Packages and locations: existing slugs are left alone, so it never overwrites edits made in /admin.
// Campaigns: a new slug is added whole. For an existing one, only what lives in the code is refreshed
// (form questions, texts, WhatsApp template); what /admin controls is kept: on/off, dates, photos,
// ad spend. That's how a change to src/content/campaigns reaches production.
// Run: DATABASE_URL=… pnpm --filter photo db:seed
import { campaigns, getDb, insertMissingLocations, insertMissingPackages, listCampaigns } from "@oscarolg/db";
import { FIXTURES } from "../src/lib/campaigns";
import { locationSeedRows } from "../src/lib/locations";
import { weddingOfferSeedRows } from "../src/lib/wedding-offer";

const db = getDb();
const existing = new Set((await listCampaigns(db)).map((c) => c.slug));
for (const f of FIXTURES) {
  await db
    .insert(campaigns)
    .values({
      ...f,
      startsAt: f.startsAt ? new Date(f.startsAt) : null,
      endsAt: f.endsAt ? new Date(f.endsAt) : null,
    })
    .onConflictDoUpdate({
      target: campaigns.slug,
      set: {
        type: f.type,
        copy: f.copy,
        fields: f.fields,
        coreFields: f.coreFields,
        requiredCoreFields: f.requiredCoreFields,
        whatsappTemplate: f.whatsappTemplate,
      },
    })
  console.log(existing.has(f.slug) ? `updated ${f.slug} (questions and texts; on/off, dates and photos kept)` : `added ${f.slug}`);
}
const added = await insertMissingPackages(db, weddingOfferSeedRows());
console.log(`wedding packages added: ${added.length ? added.join(", ") : "none (already in the database)"}`);
const places = await insertMissingLocations(db, locationSeedRows());
console.log(`locations added: ${places.length ? places.length : "none (already in the database)"}`);
process.exit(0);
