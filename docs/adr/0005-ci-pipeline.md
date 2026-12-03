# ADR 0005 — CI with GitHub Actions + Turborepo

- **Status:** Accepted (2026-12-03)

## Context
There was no CI. One person maintains the site with Claude sessions that open PRs, so something must
check every PR before Vercel deploys it.

## Decision
- `.github/workflows/ci.yml` runs on every PR and on pushes to `main`: `pnpm install --frozen-lockfile`, then
  `turbo run lint typecheck test build`. On PRs it uses `--affected`, so only the apps/packages touched
  by the change (and the ones that depend on them) run.
- `.github/workflows/legacy.yml` runs only when `legacy/` changes: typecheck + build are blocking.
  Lint (28 known errors) and tests (1 known failure) run but don't block, because the legacy app is being
  replaced, not cleaned up.
- Every workspace package has `lint`, `typecheck` and `test` scripts (or a subset where nothing applies).
- Lighthouse CI is added by session 2. The `/prelaunch-check` skill covers it manually until then.
- No remote Turborepo cache for now (free, simple). Revisit if CI gets slow.

## Consequences
- + Every PR from any session gets the same checks. Cheap on GitHub's free minutes.
- − `--affected` needs full git history (`fetch-depth: 0`), which makes checkout slightly slower.
