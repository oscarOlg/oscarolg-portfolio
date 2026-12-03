# ADR 0007 — Hosting: stay on Vercel Hobby for now, decide before launch

- **Status:** Proposed. Oscar decides before phase 3 (launch).

## Context
All projects are on Vercel's free **Hobby** plan. Vercel's fair-use guidelines limit Hobby to
personal, non-commercial use, and www.oscarolgphoto.com is a business site. Oscar wants to keep costs
near zero while the business is starting. The dev portfolio (`apps/dev`) is personal, so Hobby fits it.

## Options for the photo site
| Option | Cost | Notes |
|---|---|---|
| Stay on Vercel Hobby | 0 | Simplest. Against Vercel's terms for commercial use, so Vercel could ask us to upgrade. |
| Vercel Pro | ~US$20/month | No code changes. Also unlocks more build minutes and analytics. |
| Cloudflare Workers (OpenNext adapter) | 0 (free plan allows commercial use) | Next.js runs with small adjustments. Image optimization works differently (we use Cloudinary anyway, ADR 0002). |
| Netlify free plan | 0 | Next.js support via its adapter. Check its current limits. |

Prices and terms change. Re-check each provider's current terms page before deciding.

## Proposed decision
- **Now:** keep everything on Vercel Hobby. No new spending.
- **`apps/dev`:** Vercel Hobby (personal use, fits the terms).
- **Before the photo-site launch:** pick Vercel Pro if revenue allows, or move `apps/photo` to Cloudflare.
  Keep `apps/photo` free of Vercel-only features (no Vercel KV/Blob, no Edge Config) so moving stays easy.

## Consequences
- + No cost now; hosting stays portable.
- − Stays in a terms gray zone until launch.
