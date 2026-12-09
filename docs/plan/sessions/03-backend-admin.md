# Session 3 — Backend, admin & media pipeline

**Start with:** "Read `docs/plan/README.md`, ADR 0002 and `docs/plan/sessions/03-backend-admin.md`, then let's start."

## Goal
Replace Sanity and all upload scripts with a small admin you can use from your iPad, backed by a
real database. This is also the main **full-stack** showcase for the dev portfolio.

## Scope
1. **Confirm ADR 0002** (Postgres/Neon + Drizzle + Cloudinary + Auth). Check current free-tier
   limits of each service and record them in the ADR.
2. **Schema** in `packages/db` (first draft):
   - `galleries` (slug, type: wedding|portrait|collab, title es/en, venue, date, cover, published)
   - `photos` (gallery_id, cloudinary_id, width, height, alt es/en, position, featured_on)
   - `testimonials` (names, text es/en, gallery_id, rating, published)
   - `packages` (service, name es/en, price_mxn, features es/en, visible, position)
   - `campaigns` (slug, type: giveaway|mini-session|…, copy es/en, images, form schema, starts/ends, active)
   - `leads` (campaign_id nullable, name, partner, wedding date/venue, story, answers json,
     source/utm, fbclid, status: new → session offered → session done → booked/lost, created_at)
3. **Admin `/admin`** (protected, single user, works well on iPad):
   - Galleries: create, drag-drop upload (direct to Cloudinary), reorder, choose cover, publish.
   - Campaigns: create/clone a dynamic, activate/deactivate.
   - Leads/entries: read love stories, pick winners, move status (new → session offered →
     session done → booked/lost). This gives the real funnel numbers for session 4.
   - Testimonials, packages/prices.
4. **API for Claude**: a few authenticated route handlers (e.g. `POST /api/admin/galleries`) so
   a future session can add a gallery from files you share — no scripts on your PC.
5. **Lead capture**: Server Action → validate (zod) → save lead → send Conversions API event
   (with session 4) → return WhatsApp link.
6. **Migration**: one-time import of the photos/testimonials worth keeping from Sanity; then
   remove Sanity entirely.

## Done when
You can publish a new wedding gallery from your iPad in under 5 minutes, and every form
submission appears in `/admin/leads`.

## Phase 2: private client galleries (replaces Pixieset), see [ADR 0010](../../adr/0010-client-galleries.md)
Start only after phase 1 (campaigns/leads, then website galleries) is done. Oscar keeps Pixieset until
2–3 pilot deliveries have gone well. Ask Oscar before creating any Cloudflare resources.
1. **Storage:** private Cloudflare R2 bucket; Postgres keeps metadata only. Signed, short-lived URLs.
2. **Upload from iPad:** presigned multipart uploads straight to R2; the browser also makes a ~2048 px
   viewing copy and a ~400 px thumbnail.
3. **Client gallery:** private link + password, mobile-first, single-photo download, "download all" as
   ZIP(s) Oscar uploads, 6-month expiry (daily job deletes R2 objects; Drive is the backup).
4. **Favorites:** couple selects and submits; Oscar copies the file-name list into a Lightroom filter.
5. **Then:** activity log (views/downloads), emails (ready / favorites submitted / 2-week expiry
   reminder), highlight-film section (MP4 on R2).
6. **Later, not phase 2:** live photo-booth gallery (QR code, photos within minutes).

Estimate: 3–4 weeks (must-haves 2–3, extras ~1), plus pilots.

## Notes
- Until phase 2 replaces it, Pixieset delivers galleries to clients; the website only shows curated selects.
- Integration tests against a test database (Neon branch) in CI.
