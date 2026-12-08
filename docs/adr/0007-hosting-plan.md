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

## Things to check while adapting (session 2)
- Free-plan Worker limits (script size after compression, CPU time per request). If the built
  site doesn't fit, the fallback is Workers Paid (about US$5/month). Ask Oscar before paying.
- The Neon driver works on Workers (`@neondatabase/serverless`, HTTP/WebSocket).
- Env vars and secrets move to the Cloudflare project. The DB migration workflow stays in GitHub Actions.
- Re-check Cloudflare's current limits and terms before launch: prices and limits change.

## Consequences
- + Free and allowed for a business site.
- + Cloudflare account is also needed for R2 client galleries (ADR 0010): one account for both.
- − Adapter work and a new deploy pipeline before launch; launch checklist changes.
- − Two hosts to know (Vercel for `apps/dev`, Cloudflare for `apps/photo`).
