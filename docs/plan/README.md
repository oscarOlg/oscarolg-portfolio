# Oscar Olg — Master Plan

This is the single place that ties everything together: photography business, website rebuild,
marketing, and the software-engineering portfolio. Each workstream runs in **its own Claude
session** with a brief in [`sessions/`](./sessions). This file and the ADRs in
[`/docs/adr`](../adr) are the shared memory between those sessions.

> Rule for every session: read this file + your session brief first. When you make a decision
> that affects other workstreams, write an ADR and update the "Decisions" table below.

---

## Goals

1. **Book more weddings** with less manual work (primary revenue).
2. **Create a portrait revenue stream** (today: collaborations only, no paid leads).
3. **A site that's easy to maintain** for one person + Claude, with no scripts to remember.
4. **Show full-stack engineering skills** to employers, using this real business as the case study.

## Business snapshot (Dec 2026)

- Live site: **www.oscarolgphoto.com**
- Small one-person business: a handful of weddings a year, booked well ahead. Portraits are
  collaborations only so far (no paid portrait leads yet).
- Very small monthly Meta Ads budget. It's tiny, but the return on it is high, because one booked
  wedding pays for years of ads.
- Early stage: legal/admin basics (contracts, terms) are still being set up (session 6).

> Real figures (revenue, ad spend, bookings, conversion rates) are private:
> Google Drive → `Recursos para negocio / Estrategia y docs del sitio (antes en GitHub) / Números del negocio (privado)`. Sessions read them with the Google Drive connector. Don't copy them into this repo.

### The funnel that works (protect it!)
```
Meta ad → /landing/engagement-giveaway → "love story" form → WhatsApp
       → free couple session → couple meets Oscar + sees the work → books wedding
```
Most bookings came from this. The free session works as the sales meeting. The rebuild must
keep this page working (ads link to it) and turn it into a **reusable campaign system** so new
dynamics (portrait minis, XV años, San Valentín…) are a new config, not new code.

**What this means for priorities:** the giveaway funnel is the proven engine — improve and
measure it first (today its entries are not stored, only sent to WhatsApp). At this budget Meta
can't optimize on conversions, so keep ad tests small and focused on the giveaway. Free levers
next: Google Business Profile + reviews, referrals, Instagram content.
Server-side tracking (CAPI) is still worth building, but mainly for later scale and for the CV.

## Current state (summary — details in [audit-current-site.md](./audit-current-site.md))

- Next.js 16 + React 19 + Tailwind + Sanity + EmailJS on Vercel. ~7.8k lines of TS.
- ~14 source files and ~16 library functions are never imported (dead code).
- Content is split across Sanity, `src/config/*.json`, `src/i18n/*.json` and several `.md` docs,
  with **conflicting wedding prices** between them.
- 13 one-off Node scripts to upload/seed/patch content → the main maintenance pain.
- Language switch is client-side only → English pages are invisible to Google.
- Meta Pixel is browser-only; no server-side tracking; leads aren't stored anywhere.
- No CI pipeline.

## Target architecture (proposed — see ADRs)

```
oscarolg-portfolio/              (pnpm + Turborepo monorepo, public repo)
├── apps/
│   ├── photo/                   Photography site (Next.js, es + en routes)
│   │   ├── /                    public pages (server-rendered)
│   │   └── /admin               private: galleries, testimonials, prices, leads
│   └── dev/                     Software-engineer portfolio (Next.js + MDX)
├── packages/
│   ├── db/                      Postgres schema + migrations (Drizzle ORM)
│   ├── ui/                      shared React components / design tokens
│   └── config/                  shared tsconfig, eslint, tailwind presets
├── docs/
│   ├── plan/                    this plan + session briefs
│   └── adr/                     architecture decision records
└── .github/workflows/           CI: lint, typecheck, test, build, Lighthouse
```

| Concern | Choice | Why |
|---|---|---|
| Backend | Next.js Server Actions + Route Handlers (Node) | Full-stack in one deployable; no extra server to host or pay for |
| Database | Postgres (Neon free tier) + Drizzle ORM | Real SQL experience for the CV; free; typed schema & migrations |
| Images | Cloudinary (free tier) | Upload from iPad, automatic resizing/format, no image-optimization bill |
| Auth (admin only) | Auth.js or Better Auth, single admin user | Learning value, protects `/admin` |
| Page copy (text) | JSON/MDX files in the repo | Claude can edit directly via PR; versioned; no CMS to manage |
| Dynamic content | DB via `/admin` (galleries, prices, testimonials, leads) | Edit from phone/iPad without code |
| i18n | `/es` and `/en` routes (next-intl) + hreflang | Bilingual SEO for Juárez **and** El Paso |
| Lead capture | Server Action → DB → Meta Conversions API → WhatsApp | Every lead is stored and measured |
| Personal data (Oscar, 2026-12-10) | Minimum data: campaign forms have no phone or email field (WhatsApp gives the number); CAPI matches on fbp/fbc, IP and UA (no name or phone, ADR 0011). Privacy contact is WhatsApp. One-line cookie note in the footer, no consent banner | Less data to protect; the notice stays short |
| Client galleries | Pixieset now → own galleries on Cloudflare R2 (phase 2, [ADR 0010](../adr/0010-client-galleries.md)) | Cancel Pixieset after 2–3 pilot deliveries |

### The new photo workflow (replaces all upload scripts)

```
Lightroom (iPad/PC) → export web-size JPGs → open site.com/admin on iPad
  → "New gallery" → drag photos in → reorder, pick cover, mark "featured on homepage"
  → Publish.  Done. No scripts.
```
Claude can also do it for you: share a Google Drive folder or the exported files in a session
and ask "add this as the Ana & Luis gallery" — the admin will have an API the session can call.

## How to run the sessions

Each workstream is a separate Claude Code session on this repository (claude.ai/code or the
Claude app → new session → repo `oscarolg-portfolio`). Paste the "Start with" line from the
brief as the first message. Each session works on its own branch and opens a PR into `main`
when you ask. The planning session can also create them for you.

## Workstreams & sessions

| # | Session | Brief | Depends on |
|---|---|---|---|
| 0 | **Planning / orchestration** (this one) | this file | — |
| 1 | Platform & AI setup | [01-platform.md](./sessions/01-platform.md) | — |
| 2 | Photo site UX & rebuild | [02-photo-site.md](./sessions/02-photo-site.md) | 1 |
| 3 | Backend, admin & media pipeline | [03-backend-admin.md](./sessions/03-backend-admin.md) | 1 |
| 4 | Marketing, tracking & SEO | [04-marketing.md](./sessions/04-marketing.md) | 2, 3 for tracking code; strategy can start now |
| 5 | Dev portfolio & career | [05-dev-portfolio.md](./sessions/05-dev-portfolio.md) | 1 |
| 6 | Business operations | [06-business-ops.md](./sessions/06-business-ops.md) | — |

Sessions 4 (strategy part), 5 (content part) and 6 can start right away in parallel.
Session 1 should finish before 2, 3 and the code part of 5.

## Phases

1. **Foundation** — monorepo skeleton, CI, CLAUDE.md, cleaned-up agents. Old site keeps running.
2. **Build** — new photo site (UX first), admin + DB + Cloudinary, lead capture.
3. **Launch** — migrate content, redirects from old URLs, switch domain, verify tracking.
4. **Grow** — local SEO, portrait offers, Meta campaigns on top of real tracking, monthly reviews.
5. **Showcase** — case study + dev site live; repo polished for recruiters.

## Decisions

| ADR | Decision | Status |
|---|---|---|
| [0001](../adr/0001-rebuild-as-monorepo.md) | Rebuild in this repo as a pnpm/Turborepo monorepo | Accepted |
| [0002](../adr/0002-content-and-media.md) | Drop Sanity; Postgres + Cloudinary + in-repo copy; own `/admin` | Accepted |
| [0003](../adr/0003-dev-portfolio-location.md) | Dev portfolio = `apps/dev` on a free subdomain | Proposed |
| [0004](../adr/0004-monorepo-layout-and-legacy-cutover.md) | Live site moves unchanged to `legacy/` (npm, outside the workspace); Vercel Root Directory → `legacy` at merge | Accepted |
| [0005](../adr/0005-ci-pipeline.md) | GitHub Actions + Turborepo `--affected`; legacy lint/tests non-blocking | Accepted |
| [0006](../adr/0006-claude-code-setup.md) | CLAUDE.md files for knowledge; 2 subagents + `/prelaunch-check`; Copilot agents removed | Accepted |
| [0007](../adr/0007-hosting-plan.md) | Photo site on Cloudflare Workers (free, OpenNext); `apps/dev` stays on Vercel Hobby. Page cache on KV + D1, no card (amended 2026-12-09) | Accepted |
| [0008](../adr/0008-photo-site-contracts.md) | Photo site ↔ backend contracts: Cloudinary `next/image` loader, one `submitLead` Server Action, campaign config shape. Campaigns switched on/off in `/admin/campanas`; off = "promotion ended" page, never 404 (amended 2026-12-10) | Accepted |
| [0009](../adr/0009-admin-auth.md) | Admin login: one password hashed with PBKDF2 (fits Cloudflare's 10 ms CPU limit; was scrypt) + signed cookie, no auth library | Accepted |
| [0010](../adr/0010-client-galleries.md) | Client galleries: replace Pixieset with own galleries on Cloudflare R2 (session 3, phase 2) | Accepted |
| [0011](../adr/0011-lead-data-and-analytics.md) | Leads stored as anonymous metrics + lead code (no names/stories); Meta Pixel + CAPI kept, GA4 removed, Cloudflare Web Analytics added | Accepted |

## Open questions (for Oscar)

- [x] Live domain: www.oscarolgphoto.com
- [x] Bookings come mostly from the giveaway landing page.
- [x] Giveaway funnel: entries → almost all "win" → some reply and book the video call → free
      session → a good share book a wedding. Campaigns run about every 2 months.
      Real counts and conversion rates: private Drive doc (see Business snapshot).
- [ ] Oscar has his own leads → conversion method for the giveaway; share it in session 4.
- [x] Google Drive is connected (sessions can read contracts and private docs).
- [x] The repo **stays public** (Oscar's decision, Dec 2026), so recruiters can see the code, history and CI.
      Real business figures and the business docs live in Google Drive. The old git history still
      contains the April 2026 docs, and Oscar accepted that (low risk).
- [x] Hosting: the photo site goes to **Cloudflare Workers, free plan** (Oscar, 2026-12-08);
      the dev portfolio stays on Vercel Hobby → [ADR 0007](../adr/0007-hosting-plan.md).
- [x] No payment card on Cloudflare for now: page cache on **Workers KV** instead of R2 (Oscar, 2026-12-09).
      KV namespace + D1 database created. R2 (and the card) only when client galleries start (phase 2).
- [x] Private business docs → **Google Drive**: `Recursos para negocio / Estrategia y docs del sitio
      (antes en GitHub)`. These are archived old versions. Sessions 4 and 6 review them with Oscar and
      write current versions there. Old technical/analytics notes → `legacy/docs/archive/`.

## Explainers (plain-language)

- [Ad tracking & Conversions API](./explainers/ad-tracking-capi.md)
- [Local SEO](./explainers/local-seo.md)
- [Full-stack architecture choices](./explainers/fullstack-architecture.md)
- [Claude agents, skills, MCP — what to keep](./explainers/claude-setup.md)
