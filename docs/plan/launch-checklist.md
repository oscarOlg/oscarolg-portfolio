# Photo site launch checklist (`apps/photo` → www.oscarolgphoto.com)

Owner: session 2, with session 3 (DB, admin, media), session 4 (tracking) and session 6 (privacy
notice). Status as of 2026-12-07. Tick items as they're done.

## Already in place (code, on `claude/02-photo-site`)

- [x] All public pages, es + en: `/`, `/bodas`, `/portafolio`, `/locaciones`, `/sobre-mi`, `/contacto`,
      `/landing/engagement-giveaway`, `/landing/sesion-concepto`, `/aviso-de-privacidad` (placeholder).
- [x] **Giveaway URL unchanged:** `/landing/engagement-giveaway` (with `?fbclid=…&utm_…`) returns 200.
- [x] Permanent (308) redirects from the old site's URLs (`next.config.ts`):

      | Old | New |
      |---|---|
      | `/services` | `/bodas` |
      | `/portfolio`, `/portfolio/*` | `/portafolio` |
      | `/about` | `/sobre-mi` |
      | `/contact` | `/contacto` |
      | `/private-investment-guide` | `/bodas` |
      | `/studio`, `/studio/*` | `/` |
      | `/es` | `/` |

- [x] `robots.txt`, `sitemap.xml` (8 pages × 2 languages with hreflang), canonical + hreflang on every
      page, share image (`/og-image.jpg`, campaign hero on landings), favicon, bilingual 404.
- [x] **Indexing switch:** the site is `noindex` and `robots.txt` blocks everything unless
      `SITE_INDEXING=on`. It's read at **build** time, so changing it needs a redeploy. `/admin` is always
      `noindex` (meta + `X-Robots-Tag`) and disallowed in robots.
- [x] Lighthouse (mobile, local, photos blocked in the sandbox): accessibility 100 on every page,
      performance 92–97, SEO 92 (only the canonical-domain check, which fails on localhost by design), CLS 0.
      Mobile LCP ≈ 3 s on text here; to be measured with real photos on the Vercel preview.
- [x] Lighthouse CI on every PR touching the photo site (`.github/workflows/photo-lighthouse.yml`):
      fails on accessibility < 90 or CLS > 0.1, warns on the rest.
- [x] No internal broken links; every WhatsApp link has a pre-written message.

## Blocking: decide or do before the switch

1. **Hosting plan (Oscar, ADR 0007).** Vercel Hobby is for non-commercial use. Choose **Vercel Pro**
   or **Cloudflare** before the business site moves to the new app.
2. **Merge to `main`:** PRs for `claude/02-photo-site` and `claude/03-backend-admin` (the branches are
   in sync; either can go first). CI green.
3. **Vercel project for `apps/photo`** (recommended: a *new* project, so the old one stays as an instant
   rollback):
   - Root Directory `apps/photo`, framework Next.js, Node 24, install `pnpm install --frozen-lockfile`.
   - Env vars (Production + Preview, names from `apps/photo/.env.local.example`):
     `DATABASE_URL`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `LEAD_IP_SALT`, `ADMIN_PASSWORD_HASH`, `AUTH_SECRET`,
     `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
     `DATABASE_URL_UNPOOLED` is only for migrations (GitHub workflow), not needed in Vercel.
   - `SITE_INDEXING=on`: **Production only**, added on switch day (step 5 below).
   - Where each value comes from (session 3):
     - `DATABASE_URL`: Neon → Connect → **Connection pooling on** (host contains `-pooler`).
     - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary
       dashboard (free account, see 3b). Without them the site still works, but uploads in /admin fail.
     - `ADMIN_PASSWORD_HASH`, `AUTH_SECRET`, `LEAD_IP_SALT`: no terminal needed. Deploy once without them,
       open `<preview>/admin/login`. While they're missing it shows a **setup screen**: choose the admin
       password and it prints the three values to copy into Vercel. Redeploy, and the screen becomes the
       normal login. The password itself is never stored.
     - `NEXT_PUBLIC_WHATSAPP_NUMBER`: same value as the old Vercel project.
3b. **Cloudinary account** (Oscar, free plan, no card): needed for photo uploads in /admin.
4. **Privacy notice text** (session 6) on `/aviso-de-privacidad`. The giveaway forms collect personal
   data (LFPDPPP), so the placeholder shouldn't go live.
5. **Tracking** (built by session 2, verified by session 4 + Oscar; spec
   `docs/marketing/tracking-plan.md` on `claude/04-marketing`):
   - Vercel env: `NEXT_PUBLIC_FB_PIXEL_ID`, `NEXT_PUBLIC_GA_MEASUREMENT_ID` (public IDs, same names as
     the old site), `META_CAPI_ACCESS_TOKEN` (secret: Oscar pastes it into Vercel himself).
     For preview verification only: `META_TEST_EVENT_CODE`, and `TRACKING_PREVIEW=on` (or open the preview
     with `?debug_tracking=1`). Scripts load in Production only otherwise, and never on `/admin`.
   - Browser: PageView (every page), ViewContent (landings, `/bodas`), Lead (giveaway stored, shares
     `eventId` with the server), Contact (WhatsApp buttons). No personal data.
   - Server: CAPI `Lead` via `sendMetaLeadEvent()` (`src/lib/tracking/meta-capi.ts`), called by session 3's
     `submitLead` inside `after()`.
   - Verified on the preview (PageView, ViewContent, Lead deduplicated Browser + Server, Contact) before the switch.
6. **Prices** entered in `/admin/paquetes` (production DB). Until then `/bodas` shows "Inversión a consultar".
7. **Database up to date:** after the merge, GitHub → Actions → **Database (migrate + seed)** → Run
   workflow, with "Branch with the database code" = `main` (the default once session 3's branch is
   merged). Run it before the new app's first deploy, and again whenever `packages/db/migrations` changes.
   Today it applies migration 0001 (`locations`) and seeds the 23 places. It's safe to repeat: applied
   migrations are skipped, and the seed never overwrites edits.
8. **Photos moved from Sanity** (session 3): the site's built-in photo lists now use Cloudinary ids
   (`sanity/<id>`), so the photos must be copied **before the first deploy**:
   - GitHub → Settings → Secrets and variables → Actions: add `CLOUDINARY_CLOUD_NAME`,
     `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (same values as in Vercel).
   - Run **Database (migrate + seed)** with **Import Sanity photos** ticked. Cloudinary copies the 39
     site photos (max 2560 px) and archives the other Sanity portfolio photos in hidden galleries.
     Empty "Fotos del sitio" spots get today's photos, and spots Oscar already chose are kept. The
     giveaway photos are updated. It must end green: a failed site photo fails the run. Safe to repeat.
   - If the log says the archive was skipped (private dataset), add `SANITY_API_TOKEN` as a secret
     (Sanity → API → Tokens, Viewer) and run it again. The site photos don't need it.

## Not blocking (can follow the launch)

- After a stable week, Sanity can be shut down: the new site no longer loads anything from it (step 8).
- Oscar picks home/portfolio photos in the admin, adds location photos (locations editor, session 3),
  and sends more photos of himself for `/sobre-mi`.

## Switch day

1. Deploy `main` to the new Vercel project. Open the **preview URL**.
2. Run `/prelaunch-check <preview-url>` and fix anything blocking.
3. On the preview: submit a **test giveaway entry**. It must show in `/admin/leads`, WhatsApp must
   open with the message, and the Pixel `Lead` and CAPI events must fire. Then delete the test lead.
4. Check the Lighthouse numbers on the preview with real photos (target LCP < 2.5 s).
5. Add `SITE_INDEXING=on` to **Production** env and redeploy.
6. Move the domains `www.oscarolgphoto.com` and `oscarolgphoto.com` from the old Vercel project to the
   new one (Vercel → Project → Domains). Keep the old project as is.
7. On the live domain, check:
   - `/landing/engagement-giveaway` loads and submits;
   - each old URL in the table above redirects;
   - `/robots.txt` allows, `/sitemap.xml` lists pages;
   - `/admin` asks for login.
8. Google Search Console: submit `https://www.oscarolgphoto.com/sitemap.xml`; inspect `/` and the giveaway URL.
9. Watch for 48 h: Vercel runtime errors, `/admin/leads` (entries arriving), Meta Events Manager.

## Rollback (minutes)

Move the domains back to the old Vercel project (Root Directory `legacy/`). Nothing in `legacy/`
changes, so the old site comes back exactly as it was. Ads keep pointing at the same URL either way.

## After a stable week

- Retire `legacy/` and the old Vercel project (ADR 0004), then remove Sanity once the photos are in Cloudinary.
