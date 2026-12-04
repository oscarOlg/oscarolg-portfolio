# ADR 0002 — Content & media: Postgres + Cloudinary + own admin (drop Sanity)

- **Status:** Accepted (session 3, 2026-12-03). Free-tier limits below; admin auth in ADR 0009.

## Context
Sanity was hard to manage mostly because of the upload/seed scripts and an unclear schema, not
Sanity itself. Photo workflow: Lightroom (iPad/PC) → export → Pixieset for clients; Google Drive
for collaborations. Oscar wants to update content from the iPad or ask Claude to do it, and wants
full-stack experience.

## Options considered
1. **Keep Sanity, redesign schema** — least code; dashboard included; less learning value; still a
   third place for data.
2. **Files in repo + Cloudinary** — simplest; but every photo change is a commit (bad on iPad).
3. **Postgres + Cloudinary + own `/admin`** — most work; best iPad workflow; strongest full-stack showcase.

## Decision (proposed)
Option 3. Page copy stays in repo files; galleries, testimonials, packages and leads live in
Postgres (Neon) managed through `/admin`; images in Cloudinary. Pixieset stays for client delivery
for now; ADR 0010 replaces it later with our own galleries on Cloudflare R2.

## Consequences
- + One workflow, no scripts; Claude can use the admin API; leads stored.
- − We build and maintain the admin (auth, upload UI). Mitigation: keep it minimal.
- Vercel plan for commercial use: see ADR 0007.

## Free-tier limits (checked 2026-12-03)
Re-check before launch; these change often.

| Service | Free plan | What happens at the limit | Fits our use? |
|---|---|---|---|
| **Neon** (Postgres) | 1 GB storage per project, 100 CU-hours compute per project/month, 10 branches per project, 5 GB network transfer/month, scale-to-zero after 5 min idle (can't be disabled), 6 h restore history | Compute pauses until next month; writes that grow storage fail. Data is not deleted. | Yes. Leads + gallery metadata are a few MB. First request after idle has a ~1 s cold start. |
| **Cloudinary** (images) | 25 credits/month, shared pool: 1 credit = 1 GB storage **or** 1 GB bandwidth **or** 1,000 transformations. 3 users. No credit card, no paid overage. | Warnings near 90%; an account that stays over can be disabled → images stop loading. | Yes if we upload web-size JPGs (~2048 px) and cache transformed sizes. Watch bandwidth during ad campaigns. |
| **Auth** (Better Auth / Auth.js) | Open-source library, runs inside our app, data in our Postgres | — | No extra account needed. |

Sources: neon.com/docs/introduction/plans, cloudinary.com/pricing.
