# ADR 0004 — Monorepo layout, and keeping the live site in `legacy/`

- **Status:** Accepted (2026-12-03)

## Context
ADR 0001 chose a pnpm + Turborepo monorepo. The current site (Next.js 16 + Sanity, npm) serves
www.oscarolgphoto.com from the repo root through the Vercel project `oscarolg-portfolio`. Meta ads point at
`/landing/engagement-giveaway`, which produces most bookings, so it can't go down.

## Decision
- The current app moves **unchanged** into `legacy/` (git keeps the history as renames). It keeps
  its own `package-lock.json` and is **not** a pnpm workspace member, so its dependencies and build don't change.
  `legacy/vercel.json` pins `npm ci` / `npm run build` so Vercel doesn't treat it as a Turborepo app.
- New code lives in `apps/photo`, `apps/dev`, `packages/{ui,config,db}` (scope `@oscarolg/*`).
  Packages export TypeScript source (no build step). Apps compile them with `transpilePackages`.
- Node 24 (matches Vercel), pnpm 10 via `packageManager`.
- When `apps/photo` launches (phase 3), the domain moves to the `oscarolg-photo` Vercel project and
  `legacy/` is deleted.

## Cutover checklist (when this branch merges into `main`)
The live project builds from the repo root today. After the merge the root has no Next.js app, so
**the Root Directory setting has to change at the same time as the merge**:
1. Vercel → project `oscarolg-portfolio` → Settings → Build and Deployment → Root Directory: `legacy` → Save.
2. Merge the PR.
3. Watch the production deployment (Deployments tab) until it is **Ready**, then open
   https://www.oscarolgphoto.com and https://www.oscarolgphoto.com/landing/engagement-giveaway.
4. If the build fails, the previous deployment stays live (Vercel only switches the domain after a
   successful build). To go back fully, use "Instant Rollback" and set Root Directory back to empty.

Doing step 1 a few minutes before step 2 is fine. Pushes to `main` in between would fail to build,
and the live site stays as it is.

## Consequences
- + Zero changes to the live site's code; easy rollback; history preserved.
- + New apps start clean with shared config and CI.
- − Two package managers in one repo until launch (npm in `legacy/`, pnpm elsewhere).
- − Preview deployments of `oscarolg-portfolio` for branches created before the merge fail (they
  build from the root). That only affects previews.
