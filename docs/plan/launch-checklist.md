# Photo site launch checklist (`apps/photo` → www.oscarolgphoto.com)

Owner: session 2, with session 3 (DB, admin, media), session 4 (tracking) and session 6 (privacy
notice). Status as of 2026-12-08. Tick items as they're done.

**Hosting: Cloudflare Workers, free plan** (Oscar, 2026-12-08, ADR 0007), via the OpenNext adapter.
`legacy/` stays on Vercel (project `oscarolg-portfolio`) as the rollback target.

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
      Mobile LCP ≈ 3 s on text here; to be measured with real photos on the Cloudflare preview.
- [x] Lighthouse CI on every PR touching the photo site (`.github/workflows/photo-lighthouse.yml`):
      fails on accessibility < 90 or CLS > 0.1, warns on the rest.
- [x] No internal broken links; every WhatsApp link has a pre-written message.
- [x] **Runs on Cloudflare Workers** (OpenNext 1.20.18, Next 16.4.6, `wrangler.jsonc`, `open-next.config.ts`).
      Tested locally on Cloudflare's runtime: all pages, redirects, i18n, giveaway submit, favourites,
      lightbox, `/admin` gate, robots/sitemap. Worker size **1.8 MiB gzip** (free plan limit 3 MiB);
      `.github/workflows/photo-cloudflare.yml` fails any PR that would exceed it.
      Request middleware is `src/middleware.ts` (edge), not Next 16's `proxy.ts`: the adapter's Node
      middleware crashed on any request with a cookie.
- [x] Caching on the free tier: pages cached in **Workers KV** (no card needed, ADR 0007), `revalidatePath` from /admin via a **D1** tag cache,
      background refresh in-worker; cached pages are served before Next.js loads (low CPU). Pages re-read
      hourly (campaign pages) or daily (`/bodas`, `/portafolio`) as a safety net; admin saves refresh them
      right away. Tested on Cloudflare's local runtime: every page served from the KV copy.
- [x] `oscarolgphoto.com` redirects to `www.oscarolgphoto.com` (308) in the middleware.

## Blocking: decide or do before the switch

1. [x] **Cloudflare account** (Oscar, free). No payment card: the page cache uses KV, not R2 (ADR 0007).
   R2 (needs a card) only when client galleries start (ADR 0010).
   **CPU check (free plan = 10 ms CPU per request):** after the first deploy, Workers → oscarolg-photo →
   Observability → CPU time. If requests regularly exceed 10 ms, the fallback is Workers Paid (~US$5/month),
   which **Oscar must approve**.
2. **Merge to `main`:** PRs for `claude/02-photo-site` and `claude/03-backend-admin` (the branches are
   in sync; either can go first). CI green.
3. **Cloudflare setup for `apps/photo`** (once, in the Cloudflare dashboard):
   - [x] **Storage (free tier, done 2026-12-09 by session 3):** KV namespace `oscarolg-photo-cache` and
     D1 database `oscarolg-photo-tags` (table `revalidations` created). IDs are in `apps/photo/wrangler.jsonc`.
   - **Workers & Pages → Create → Import a repository** (Workers Builds, GitHub app) → repo
     `oscarolg-portfolio`, project name **`oscarolg-photo`** (must match `wrangler.jsonc`).
     Root directory `apps/photo`; build command `pnpm install --frozen-lockfile && pnpm cf:build`;
     deploy command `pnpm exec opennextjs-cloudflare deploy`. Production branch `main`.
     Non-production branch builds **on**: every branch gets a preview URL (replaces Vercel previews).
     Non-production deploy command: `pnpm exec wrangler versions upload` (default; it skips filling the
     page cache, so pushes don't use KV's 1,000 writes/day).
   - **Build variables** (Settings → Build → Variables; baked in at build time, so set them here):
     `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_FB_PIXEL_ID`,
     `NODE_VERSION=24`. `SITE_INDEXING=on` is added on switch day (production only).
   - **Runtime secrets** (Settings → Variables and Secrets → type *Secret*): `DATABASE_URL`, `AUTH_SECRET`,
     `ADMIN_PASSWORD_HASH`, `LEAD_IP_SALT`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`,
     `META_CAPI_ACCESS_TOKEN`. Preview-only for verification: `META_TEST_EVENT_CODE`, `TRACKING_PREVIEW=on`.
     `DATABASE_URL_UNPOOLED` is only for migrations (GitHub workflow), not needed in Cloudflare.
     Also add `DATABASE_URL` as an encrypted **build** variable: pages are prerendered at build time, and
     without it the landings use the repo's campaign files (e.g. their `active` flag) for up to an hour after
     each deploy, until the hourly refresh reads the DB. Until then, keep the files' `active` in line with /admin.
   - **Database driver** (session 3, done): the app talks to Neon over HTTP (`@neondatabase/serverless`),
     nothing shared between requests. The admin password hash fits the free plan's 10 ms CPU limit (ADR 0009).
   - Where each value comes from (session 3):
     - `DATABASE_URL`: Neon → Connect → **Connection pooling on** (host contains `-pooler`).
     - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: Cloudinary
       dashboard (free account, see 3b). Without them the site still works, but uploads in /admin fail.
     - `ADMIN_PASSWORD_HASH`, `AUTH_SECRET`, `LEAD_IP_SALT`: no terminal needed. Deploy once without them,
       open `<preview>/admin/login`. While they're missing it shows a **setup screen**: choose the admin
       password and it prints the three values to copy into Cloudflare. Redeploy, and the screen becomes the
       normal login. The password itself is never stored.
     - `NEXT_PUBLIC_WHATSAPP_NUMBER`: same value as the old Vercel project.
3a. **Move the domain's DNS to Cloudflare** (no downtime). **Only during launch-day prep, and only with
   Oscar's explicit OK for each step**: it changes his Porkbun and Cloudflare accounts. The domain is
   registered at **Porkbun**, which runs its DNS today and points it at Vercel.
   - Cloudflare → Add a domain → `oscarolgphoto.com` → Free plan. Cloudflare copies the existing records.
   - Check the copied records match Porkbun's (the apex `A` → Vercel `216.198.79.1` today, `www`, and any
     `MX`/`TXT`, e.g. email or Google verification). **Screenshot the apex and `www` records**: they're the rollback. Set the Vercel records to **DNS only** (grey cloud), so Vercel keeps serving
     the old site exactly as today.
   - Porkbun → Domain → Nameservers → replace with the two Cloudflare nameservers. Wait for Cloudflare to
     say "Active" (usually under an hour, up to 24 h). The old site keeps working throughout.
3b. **Cloudinary account** (Oscar, free plan, no card): needed for photo uploads in /admin.
4. **Privacy notice** on `/aviso-de-privacidad` (LFPDPPP). Text by session 6, published by session 2
   (`apps/photo/src/content/privacy-notice.json`); the giveaway form and a one-line cookie note in the footer
   link to it. Privacy contact is WhatsApp. Oscar's **full legal name** (`responsibleName` in
   that file) is filled in (Oscar Ernesto Sanchez Olguin, no accents). Final text from session 6 (ADR 0011).
   No consent banner (Oscar, 2026-12-10).
   The notice's "the site doesn't store it" matches the code since PR #33 (anonymous leads, ADR 0011).
5. **Tracking** (built by session 2, verified by session 4 + Oscar; spec
   `docs/marketing/tracking-plan.md` on `claude/04-marketing`):
   - Meta Pixel + Conversions API only; Google Analytics removed (ADR 0011).
   - Cloudflare: `NEXT_PUBLIC_FB_PIXEL_ID` (build variable, public ID, same name as the old site), `META_CAPI_ACCESS_TOKEN` (secret: Oscar pastes it into Cloudflare himself).
     For preview verification only: `META_TEST_EVENT_CODE`, and `TRACKING_PREVIEW=on` (or open the preview
     with `?debug_tracking=1`). Scripts load in Production only otherwise, and never on `/admin`.
   - Browser: PageView (every page), ViewContent (landings, `/bodas`), Lead (giveaway stored, shares
     `eventId` with the server), Contact (WhatsApp buttons). No personal data.
   - Server: CAPI `Lead` via `sendMetaLeadEvent()` (`src/lib/tracking/meta-capi.ts`), called by session 3's
     `submitLead` inside `after()`.
   - Verified on the preview (PageView, ViewContent, Lead deduplicated Browser + Server, Contact) before the switch.
   - **Cloudflare Web Analytics** (cookieless, free, no code): once `www.oscarolgphoto.com` is on the Worker
     (switch day step 6), Cloudflare dashboard → Analytics & Logs → Web Analytics → add the site with
     automatic setup, so Cloudflare adds its beacon at the edge. No env var or script in the app. If automatic
     setup isn't offered for the Worker, tell session 2: the fallback is the beacon script with a public token.
6. **Prices** entered in `/admin/paquetes` (production DB). Until then `/bodas` shows "Inversión a consultar".
7. **Database up to date:** after the merge, GitHub → Actions → **Database (migrate + seed)** → Run
   workflow from `main` (it refuses any other branch: reviewed code only). Run it before the new app's
   first deploy, and again whenever `packages/db/migrations` or `apps/photo/src/content/campaigns` changes.
   Today it applies migration 0001 (`locations`) and seeds the 23 places. It's safe to repeat: applied
   migrations are skipped. The seed adds what's missing and refreshes campaign questions and texts from the
   code; on/off, dates, photos, prices and locations edited in /admin are kept.
7b. **Admin configured** (session 3): on the first Cloudflare deploy, open `/admin/login`. The setup screen
   prints `ADMIN_PASSWORD_HASH`, `AUTH_SECRET` and `LEAD_IP_SALT`; add them as Cloudflare secrets and
   redeploy. Check that `/admin/login` then asks for the password and that logging in works.
7c. **Campaigns on/off** (session 3): in `/admin/campanas`, turn **sesión concepto** off (it's still on in
   the database; the database wins over the code). Only the campaigns meant to run should say "Encendida".
8. **Photos moved from Sanity** (session 3): the site's built-in photo lists now use Cloudinary ids
   (`sanity/<id>`), so the photos must be copied **before the first deploy**:
   - GitHub → Settings → Secrets and variables → Actions: add `CLOUDINARY_CLOUD_NAME`,
     `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (same values as in Cloudflare).
   - Run **Database (migrate + seed)** with **Import Sanity photos** ticked. Cloudinary copies the 39
     site photos (max 2560 px) and archives the other Sanity portfolio photos in hidden galleries.
     Empty "Fotos del sitio" spots get today's photos, and spots Oscar already chose are kept. The
     giveaway photos are updated. It must end green: a failed site photo fails the run. Safe to repeat.
   - If the log says the archive was skipped (private dataset), add `SANITY_API_TOKEN` as a secret
     (Sanity → API → Tokens, Viewer) and run it again. The site photos don't need it.

9. **Code fixes from the December review** (`docs/reviews/2026-12-04-review.md` on `claude/review-2026-12`).
   Checked against `main` at 384f37e on 2026-12-10:
   - [ ] **P1** (session 3, in progress): when a campaign is switched off, its landing page returns a 404.
     The ad URL `/landing/engagement-giveaway` must never 404. Show a "giveaway closed" page instead.
   - [ ] **P4** (session 3): `src/lib/server/request.ts` falls back to `"dev-only-salt"` when
     `LEAD_IP_SALT` is missing. In production it should fail loudly instead of hashing IPs with a public salt.
   - [ ] **P5** (session 3): when `NEXT_PUBLIC_WHATSAPP_NUMBER` is missing, WhatsApp links have no number
     (`submit-lead.ts` uses `?? ""`). Make the production build fail without it.
   - [ ] **CF4** (session 3): `request.ts` reads `x-forwarded-for` first. On Cloudflare, read
     `cf-connecting-ip` first (it can't be spoofed by the visitor), then fall back.
   - [ ] **P7** (sessions 3 + 6): no retention rule for `leads` and `rate_limit_hits`. Decide how long each
     is kept (privacy notice, step 4) and delete older rows automatically.
   - [x] **P8** (session 2): `sesion-concepto` is `active: false` in its campaign file. The DB row is step 7c.

## Not blocking (can follow the launch)

- After a stable week, Sanity can be shut down: the new site no longer loads anything from it (step 8).
- Oscar picks home/portfolio photos in the admin, adds location photos (locations editor, session 3),
  and sends more photos of himself for `/sobre-mi`.

## Switch day

1. Merge to `main`; Workers Builds deploys it. Open the latest **preview URL** (a non-production branch
   build) or the `oscarolg-photo.<account>.workers.dev` URL.
2. Run `/prelaunch-check <url>` and fix anything blocking.
3. On that URL: submit a **test giveaway entry**. It must show in `/admin/leads`, WhatsApp must open with
   the message, and the Pixel `Lead` and CAPI events must fire. Then delete the test lead ("Borrar lead").
4. Check Lighthouse with real photos (target LCP < 2.5 s) and **Observability → CPU time** (free plan 10 ms).
5. Add the build variable `SITE_INDEXING=on` (production) and redeploy (Deployments → Retry build).
6. Worker `oscarolg-photo` → Settings → Domains & Routes → **Add custom domain** `www.oscarolgphoto.com`,
   then `oscarolgphoto.com`. Cloudflare replaces the Vercel DNS records with the Worker. Keep the old
   Vercel project untouched.
7. On the live domain, check:
   - `/landing/engagement-giveaway` loads and submits;
   - each old URL in the table above redirects, and `oscarolgphoto.com` → `www`;
   - `/robots.txt` allows, `/sitemap.xml` lists pages;
   - `/admin` asks for login.
8. Google Search Console: submit `https://www.oscarolgphoto.com/sitemap.xml`; inspect `/` and the giveaway URL.
9. Watch for 48 h: Workers Observability (errors, CPU), `/admin/leads` (entries arriving), Meta Events Manager.

## Rollback (minutes)

Cloudflare → Worker `oscarolg-photo` → Domains & Routes → remove both custom domains. Then DNS →
re-add the apex and `www` records exactly as in the step 3a screenshot (apex `A` was `216.198.79.1`), DNS only.
The Vercel project `oscarolg-portfolio` (Root Directory `legacy/`) still has the domain, so the old site
comes back exactly as it was. Ads keep pointing at the same URL either way.

## After a stable week

- Retire `legacy/` and the old Vercel project (ADR 0004), then remove Sanity once the photos are in Cloudinary.
- Vercel branch previews for `apps/photo` can be turned off once Cloudflare previews are used for review.
