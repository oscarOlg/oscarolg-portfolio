# Oscar Olg — monorepo

Photography business site (www.oscarolgphoto.com, Ciudad Juárez + El Paso) and Oscar's software-engineer
portfolio. Maintained by one person plus Claude. Simple and boring beats clever.

## Read first
- `docs/plan/README.md`: master plan, goals, the giveaway funnel, the Decisions table.
- `docs/plan/sessions/NN-*.md`: the brief for your workstream.
- `docs/adr/`: architecture decisions. If your change affects another workstream, add an ADR
  (copy the format of an existing one) and add a row to the Decisions table.

## Layout
```
apps/photo      New photography site (Next.js 16, es/en). Port 3000. Not live yet.
apps/dev        Developer portfolio (Next.js 16). Port 3001.
packages/ui     Shared React components + Tailwind v4 tokens (@oscarolg/ui, styles.css)
packages/config Shared tsconfig + ESLint presets (@oscarolg/config)
packages/db     Postgres schema/migrations with Drizzle (empty until session 3)
legacy/         THE LIVE SITE today. npm, Sanity, own lockfile. NOT part of the pnpm workspace.
docs/           plan/, adr/, brand/
```

## Commands (run from the repo root)
| Task | Command |
|---|---|
| Install | `pnpm install` |
| Run one app | `pnpm dev --filter photo` / `pnpm dev --filter dev` |
| Everything CI runs | `pnpm check` (lint + typecheck + test + build via Turborepo) |
| One task | `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm build` (add `--filter <name>`) |
| Add a dependency | `pnpm add <pkg> --filter photo` |
| Dead-code report (legacy) | `pnpm knip:legacy` |
| Legacy site | `cd legacy && npm ci && npm run dev`. Needs `legacy/.env.local` (see `.env.local.example`) |

Node 24 (`.nvmrc`, same as Vercel), pnpm 10 (`packageManager` in package.json).

## The live site must keep working
- Vercel project `oscarolg-portfolio` serves www.oscarolgphoto.com from **`legacy/`** (Root Directory).
- Meta ads link to **`/landing/engagement-giveaway`**. Never break or rename that URL. It's the main
  source of wedding bookings.
- In `legacy/`, only fix bugs and update content. Build new features in `apps/photo`.
- Before you touch `legacy/`: `cd legacy && npx tsc --noEmit && npm run build`.

## Conventions
- TypeScript strict everywhere. Prefer Server Components; add `"use client"` only for interactivity.
- Workspace packages export TypeScript source (no build step). Apps list them in `transpilePackages`.
- Styling: Tailwind v4. Brand tokens live in `packages/ui/src/styles.css`, never hard-coded hex values in apps.
- Tests: Vitest + Testing Library, next to the file (`thing.test.tsx`). Every package has a `test` script.
- Page copy lives in the repo (JSON/MDX). Dynamic content (galleries, prices, testimonials, leads) goes
  in the DB via `/admin` (ADR 0002).
- Spanish (Mexico) is the primary language. Accents must be correct. Tone: `docs/brand/guidelines.md`.
- Mobile first. Most visitors come from Instagram/Facebook ads on phones.
- Commit messages: Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `ci:`).
- Branches: one per session/task. PRs go into `main`. CI must be green (`.github/workflows/`).

## Working with Oscar
- Oscar runs the business alone and often reads on his **phone**. He can't review diffs there.
- Summaries: plain language, short, no jargon (or explain it in a few words). Use English, unless he writes in Spanish.
- **Always include the Vercel preview link** for the branch you worked on (see `/session-wrapup`), and
  end with a **"Waiting on you"** list, or "Nothing waiting on you".
- Ask before anything that costs money, touches external accounts, or changes the live site (`legacy/`).
- **Pilots** (highlight film, photo booth) stay off the public site and packages until Oscar says otherwise.
- Business decisions he gives you go to the private Drive docs (see Privacy). Technical decisions go in an ADR.
- **Record a decision the moment Oscar makes it**, in the same turn: technical → ADR + the Decisions table in
  `docs/plan/README.md` (pushed); business → the Drive doc. Then message the planning session so other
  sessions don't ask him again. Before asking Oscar anything, check the Decisions table first.
- When you finish a piece of work, run `/session-wrapup`. Before a PR is merged, run `/ready-to-merge`.
- Status of every workstream: `docs/plan/STATUS.md`. Keep your row current.

## Reporting: one inbox for Oscar
- Oscar talks to the **planning session** (`session_01EXqegsJdAhEeDhcV5qCUBj`, "Photography business strategy
  and portfolio"). He does not read every session.
- Every other session sends its results, questions and "Waiting on Oscar" items to the planning session with
  `send_message` (`/session-wrapup` does this). Put the options and your recommendation in the question, so it
  can be passed on as is. Don't wait in `AskUserQuestion` for him unless he is chatting in your session.
- **Exception:** if it's strictly necessary and important that Oscar checks something directly in your session
  (e.g. he must see it live, approve a sensitive step, or answer something only he can see), tell the planning
  session what and why. It will ask Oscar to open your session. Keep it rare.
- The planning session collects them, removes duplicates, asks Oscar, and sends his answers back.
- The **audit session (A)** works next to the planning session: it sends audit and review results there, and
  they reach Oscar unchanged.

## Privacy: this repo is public
- No secrets in code. Env vars go in Vercel (and `.env.local`, which is git-ignored).
- No pricing strategy, sales scripts, client data or contracts in the repo. Public brand rules live
  in `docs/brand/guidelines.md`.
- This repo is **public** (recruiters read it). Never write real business figures (revenue, ad spend,
  booking counts, conversion rates, client names) in it. They are in the Drive doc "Números del negocio".
- Private business docs (prices, offers, giveaway playbook, WhatsApp/call templates, contracts) live in
  Oscar's Google Drive under `Recursos para negocio / Estrategia y docs del sitio (antes en GitHub)`.
  Read them with the Google Drive connector, and never copy them into the repo.
- `legacy/docs/archive/` holds old analytics/dev notes. Their numbers are out of date.

## Claude helpers in this repo
- Subagents (`.claude/agents/`): `ux-reviewer` (screenshots + UX checklist, read-only) and
  `copywriter-es` (Spanish copy in brand voice, with English variant).
- Skills (`.claude/skills/`):
  - `/prelaunch-check`: before merging a release or switching the domain.
  - `/session-wrapup`: at the end of a piece of work. Updates `docs/plan/STATUS.md` and writes Oscar's summary with the preview link.
  - `/ready-to-merge`: before Oscar merges a PR. Checks, review, preview link, and a plain summary on the PR.
  - `/audit`: audit session only. Checks other sessions for rule breaks, unrecorded decisions, scope creep and wasted work.
  - `vercel-react-best-practices`: when writing or reviewing React/Next.js code (performance rules).
  - `web-design-guidelines`: when reviewing UI code for accessibility/UX (project overrides at the end of it).
  - `turborepo`: when changing `turbo.json`, workspace scripts or CI.
  - `neon-postgres`: when working on the database (`packages/db`, Drizzle, Neon). Read its "Project rules" first.
  - `/new-campaign`: plan a giveaway or dynamic (landing config, Meta ad copy, WhatsApp sequence, checklist).
  - `/campaign-report`: results of a finished campaign. Real figures go only to the Drive doc, never the repo.
  - `copywriting`, `marketing-psychology`, `seo-audit`: vendored marketing skills (see `docs/marketing/skills.md`).
- External skills are vendored copies (source commit noted at the bottom of each). Update them on purpose
  and review the diff. Never auto-install skills from the internet.
- Add a new agent/skill only when a task repeats. Knowledge goes in this file or in docs, not in agents.

## Cloud sessions
Chromium + Playwright are preinstalled: `require('playwright')`. Don't run `playwright install`.
