# The plan and the process

_As of 2026-12-14. Detailed plan: [docs/plan/README.md](../plan/README.md). Live status:
[docs/plan/STATUS.md](../plan/STATUS.md). Launch steps: [docs/plan/launch-checklist.md](../plan/launch-checklist.md)._

## The plan in phases

| Phase | Goal | State |
|---|---|---|
| **0. Planning** | Audit the old site, choose the stack, split the work into sessions | ✅ Done |
| **1. Platform** | Monorepo (pnpm + Turborepo), CI, Claude setup; live site moved untouched into `legacy/` | ✅ Done |
| **2. New photo site + backend** | Next.js 16 site (es/en), own `/admin`, Postgres, campaigns, tracking, privacy | ✅ Built; last 2 PRs ready |
| **3. Launch** | Cloudflare deploy, data, prices, domain switch with rollback | ⏳ Next |
| **4. Phase 2** | Own client galleries (replace Pixieset), dev portfolio, local SEO, new campaigns | Later |

## The stack (and why)

| Piece | Choice | Why |
|---|---|---|
| Site | Next.js 16 + React + TypeScript, Tailwind v4 | Oscar's own skills; fast on phones; good for the portfolio |
| Backend | Next.js Server Actions | No separate server to run |
| Database | Postgres on Neon + Drizzle | Free tier, scales to zero, typed schema |
| Photos | Cloudinary | Image resizing without server CPU |
| Hosting | Cloudflare Workers (free) via OpenNext; `apps/dev` on Vercel Hobby | Free plan allows business use (ADR 0007) |
| Admin login | One hashed password + signed cookie | Simple; one user (ADR 0009) |
| Tracking | Meta Pixel + Conversions API; Cloudflare Web Analytics | Measure ads without storing personal data (ADR 0011) |
| Lead data | Anonymous metrics + lead code | The conversation happens in WhatsApp; the site only counts (ADR 0011) |

Every technical decision is an ADR in [docs/adr/](../adr/) and a row in the Decisions table of the plan.

## How the work gets done

### Sessions
The work is split into Claude sessions, one per topic, each with a brief in
[docs/plan/sessions/](../plan/sessions/) and its own branch:

| # | Session | Owns |
|---|---|---|
| 0 | **Planning** (the "inbox") | Overall plan, decisions, relaying between Oscar and the sessions |
| 1 | Platform & AI setup | Monorepo, CI, Claude setup (done) |
| 2 | Photo site | Public pages, campaigns UI, Cloudflare adaptation, launch checklist |
| 3 | Backend & admin | Database, `/admin`, leads, Resultados, Meta booking events |
| 4 | Marketing | Giveaway process, tracking plan, campaign skills |
| 5 | Dev portfolio | `apps/dev` (after launch) |
| 6 | Business ops | Packages, pricing, contracts, privacy notice (Drive) |
| R | Code review | Quality, security, scalability, maintainability |
| A | Audit | Process: rules followed, decisions recorded, no wasted or extra work |

### One inbox
Oscar talks only to the **planning session**. Every session sends results and questions there, with
options and a recommendation. Planning combines them and asks Oscar once. His answers are recorded
and sent back. A session asks Oscar directly only when it's strictly necessary (CLAUDE.md, "Reporting").

### Decisions are written down immediately
- Technical: an ADR + the Decisions table, pushed in the same turn.
- Business (prices, offers, contracts, scripts): Oscar's private Drive docs, never this public repo.

### From work to the live site
1. A session works on its branch; CI runs lint, typecheck, tests, build, Lighthouse, the Cloudflare
   size check and a secret scan (gitleaks).
2. It opens a PR (from the template) and runs **`/ready-to-merge`**: CI, a code review, the preview
   checked on a phone-sized screen, and a ✅ / ⚠️ / ❌ verdict posted on the PR.
3. **Oscar merges** only PRs that show ✅. Claude never merges.
4. The session runs **`/session-wrapup`**: status row updated, plain summary with the preview link sent
   to planning.
5. The **review** and **audit** sessions check main and the sessions regularly; findings go to the
   owning session through planning.

### Guardrails
- The repo is public: no secrets, no prices, scripts, contracts or business figures.
- The live site (`legacy/`) is only touched for bugs, and only with Oscar's OK.
- `/landing/engagement-giveaway` must never break. Ads link to it.
- Nothing that costs money, touches Oscar's accounts or changes DNS without his explicit approval.
- Pilots stay off the public site until Oscar says so.
