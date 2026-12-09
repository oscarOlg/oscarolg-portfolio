# ADR 0007 — Hosting: the photo site moves to Cloudflare Workers (free plan)

- **Status:** Accepted (Oscar, 2026-12-08). Replaces the earlier "stay on Hobby, decide before launch".

## Context
All projects are on Vercel's free **Hobby** plan. Vercel's fair-use guidelines limit Hobby to
personal, non-commercial use, and www.oscarolgphoto.com is a business site. Oscar wants to keep costs
near zero while the business is starting. The dev portfolio (`apps/dev`) is personal, so Hobby fits it.

## Options that were considered
| Option | Cost | Notes |
|---|---|---|
| Stay on Vercel Hobby | 0 | Against Vercel's terms for commercial use. |
| Vercel Pro | ~US$20/month | No code changes. |
| **Cloudflare Workers (OpenNext adapter)** | 0 (free plan allows commercial use) | **Chosen.** Next.js runs with small adjustments. Images already go through Cloudinary (ADR 0002). |
| Netlify free plan | 0 | Not chosen. |

## Decision
- **`apps/photo`** is deployed to **Cloudflare Workers** with the OpenNext Cloudflare adapter
  (`@opennextjs/cloudflare`), free plan. The domain `oscarolgphoto.com` moves to it on launch day.
- **`apps/dev`** stays on Vercel Hobby (personal use, fits the terms).
- **`legacy/`** stays on the Vercel project `oscarolg-portfolio` until launch day. It stays as the
  instant rollback target afterwards (move the domain back), then is retired (ADR 0004).
- `apps/photo` uses no Vercel-only features (no Vercel KV/Blob/Edge Config/Analytics).
- Preview links for `apps/photo` branches: Cloudflare preview URLs replace the Vercel ones once the
  Cloudflare project exists. Until then the Vercel previews keep working for review.

## Amendment (Oscar, 2026-12-09): page cache in Workers KV, not R2
- Enabling R2 requires a payment method on the Cloudflare account, even on the free tier. Oscar chose
  **no card for now**, so the OpenNext page cache (ISR) uses **Workers KV** (`kvIncrementalCache`,
  binding `NEXT_INC_CACHE_KV`). The tag cache stays on **D1** (no card needed either).
- Created in Oscar's account (2026-12-09): KV namespace `oscarolg-photo-cache`, D1 database
  `oscarolg-photo-tags` (with OpenNext's `revalidations` table). IDs are in `apps/photo/wrangler.jsonc`
  (IDs aren't secrets).
- KV free plan: 1 GB, 100,000 reads/day, **1,000 writes/day**, changes visible everywhere within ~60 s.
  One page rebuild = one write. A production deploy writes every prerendered page (~24 entries, ~4 MB).
  To stay well under the write limit: pages not tied to campaign dates (`/bodas`, `/portafolio`)
  re-read daily; pages showing campaigns (home, `/locaciones`, landing pages) stay hourly so a giveaway
  opens/closes on time. Admin saves refresh pages right away either way (`revalidatePath`).
- **Branch previews** should use plain `wrangler versions upload` (no cache population) so pushes don't
  spend the daily write budget. Pages then fill the cache on first visit.
- Old builds' entries stay in KV (keys are per build ID). At ~4 MB per production deploy the 1 GB is
  far off; if it ever fills up, writes fail and pages are rendered on demand (slower, nothing breaks).
  Empty the namespace in the dashboard to reset it.
- If the limits ever get tight, or at phase 2 (client galleries need R2 anyway, ADR 0010), switch back
  to `r2IncrementalCache`: two lines in `open-next.config.ts` + `wrangler.jsonc`.

## Things to check while adapting (session 2)
- Free-plan Worker limits (script size after compression, CPU time per request). If the built
  site doesn't fit, the fallback is Workers Paid (about US$5/month). Ask Oscar before paying.
- The Neon driver works on Workers (`@neondatabase/serverless`, HTTP/WebSocket).
- Env vars and secrets move to the Cloudflare project. The DB migration workflow stays in GitHub Actions.
- Re-check Cloudflare's current limits and terms before launch: prices and limits change.

## Consequences
- + Free and allowed for a business site.
- + Cloudflare account is also needed for R2 client galleries (ADR 0010): one account for both.
  R2 (and so a payment method) is only needed from phase 2; until then the page cache is on KV.
- − Adapter work and a new deploy pipeline before launch; launch checklist changes.
- − Two hosts to know (Vercel for `apps/dev`, Cloudflare for `apps/photo`).
