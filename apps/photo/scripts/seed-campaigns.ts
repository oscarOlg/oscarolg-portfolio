// Copies the campaign JSON fixtures (src/content/campaigns) into the database.
// Existing slugs are left alone, so it never overwrites edits made in /admin.
// Run: DATABASE_URL=… pnpm --filter photo db:seed-campaigns
import { campaigns, getDb } from "@oscarolg/db";
import { FIXTURES } from "../src/lib/campaigns";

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
process.exit(0);
