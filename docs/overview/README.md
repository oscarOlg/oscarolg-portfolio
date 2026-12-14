# Project overview: start here

_As of 2026-12-14. Written for Oscar (phone-friendly) and for anyone reading the repo.
No business figures here: they live in Oscar's private Drive._

| File | What's in it |
|---|---|
| **This file** | The objective, where things stand, and what's left |
| [plan-and-process.md](./plan-and-process.md) | The plan in phases, and how the work gets done (sessions, PRs, reviews) |
| [claude-setup.md](./claude-setup.md) | Every Claude session, skill, agent and instruction file, and what each is for |

## The objective
Oscar is a solo wedding and portrait photographer in Ciudad Juárez + El Paso, and a frontend developer.
This repo serves three goals:

1. **More wedding bookings.** The proven engine is the **giveaway funnel**:
   Meta ad → `/landing/engagement-giveaway` → form → WhatsApp → video call → free couple session → booking.
   The new site protects that URL, stores every entry as an anonymous metric, and shows the full funnel
   per campaign, so every ad peso is measured.
2. **Less admin for a one-person business.** Prices, photos, galleries, locations and campaigns are
   edited from Oscar's phone in `/admin`. Contracts, pricing and templates live in his Drive.
3. **A developer portfolio for job search.** The repo itself (monorepo, CI, tests, ADRs) is public
   evidence of how Oscar builds software, plus a portfolio site (`apps/dev`) later.

## Where things stand

| Area | State |
|---|---|
| **Live site** (www.oscarolgphoto.com) | Unchanged, still the old site (`legacy/` on Vercel). Giveaway page works. |
| **New photo site** (`apps/photo`) | Built and merged: every page in es/en, giveaway campaigns, admin, Cloudflare hosting setup. Not live yet. |
| **Admin** (`/admin`) | Login, packages/prices, site photos, galleries (iPad upload), locations, campaigns on/off. |
| **Leads + results** | Anonymous lead codes, funnel statuses and the "Resultados" dashboard: PR #33, ready to merge. |
| **Privacy** | Short privacy notice, minimal form (no phone/email), Meta only, cookie line: PR #31, ready to merge. |
| **Tracking** | Meta Pixel + Conversions API (no names sent; bookings reported back to Meta when Oscar marks them). Google Analytics removed; Cloudflare's cookie-free stats instead. |
| **Hosting** | Cloudflare Workers, free plan, no card (ADR 0007). Storage (KV + D1) created. |
| **Business docs** (Drive) | Packages and pricing, contract (with the photo booth pilot terms), privacy notice, giveaway playbook, WhatsApp templates. |
| **Marketing tools** | `/new-campaign` and `/campaign-report` skills, tracking plan, results spec. Merged. |
| **Quality** | CI green on main. Two full code reviews (Dec 4, Dec 11) and one process audit (Dec 9); findings fixed or on the launch checklist. |
| **Dev portfolio** (`apps/dev`) | Skeleton only. Starts after the photo site launches. |

## What's left

### To launch the new photo site (in order)
1. **Merge PR #31** (privacy and form) and **PR #33** (anonymous leads + Resultados). Both are ✅.
2. **Run the database job** on GitHub (Actions → "Database (migrate + seed)" → from main).
3. **Cloudinary account** (free) + 3 GitHub secrets, then the photo import from Sanity (session 3).
4. **Prices** in `/admin/paquetes`, after the package decisions in Drive (session 6).
5. **Cloudflare deploy:** connect the repo (Workers Builds), set env vars and secrets, and
   check CPU time on the free plan (fallback ~US$5/month only with Oscar's OK).
6. **Meta:** Pixel ID in the env vars; Oscar pastes the Conversions API token into Cloudflare himself;
   20-minute test with session 4.
7. **Launch checklist** items left: admin configured, concept campaign switched off, review items
   P4/P5/CF4/P7, `/prelaunch-check`.
8. **Switch the domain:** DNS from Porkbun to Cloudflare (step by step, Oscar approves each step),
   then the domain moves to the new site. Rollback = point it back at the old Vercel project.
9. **After launch:** Cloudflare Web Analytics on, watch 48 h, retire `legacy/` later (ADR 0004).

### Small things for Oscar (no rush)
- GitHub: set the "Main" rule to the default branch only; create a "production" environment for the DB secret.
- Business: photobook cost (Signature reward); fixed packages vs a package builder (recommended: fixed).
- Delete 3 old branches (`feature/business`, `preview`, `marketing-improvement`) after checking Vercel doesn't use `preview`.
- After 21 Dec: photos and notes from the photo booth pilot.

### After launch
- **Phase 2, client galleries** on Cloudflare R2 to replace Pixieset (ADR 0010): pilot 2–3 deliveries, then cancel Pixieset.
- **Dev portfolio** (session 5).
- **Local SEO** (Google Business Profile, reviews), new campaign types (portrait minis, XV, San Valentín) with `/new-campaign`.
- **Pilots** (highlight film, photo booth) become public offers only when Oscar decides.
