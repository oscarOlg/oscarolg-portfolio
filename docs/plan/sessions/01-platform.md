# Session 1 — Platform & AI setup

**Start a new session with:** "Read `docs/plan/README.md` and `docs/plan/sessions/01-platform.md`, then let's start."

## Goal
A clean foundation that every other session builds on, without breaking the live site.

## Scope
1. **Monorepo skeleton** (ADR 0001): pnpm workspaces + Turborepo. Move the current app to
   `legacy/` (or keep on `main` untouched) and create `apps/photo`, `apps/dev`, `packages/ui`,
   `packages/config`, `packages/db` (empty for now).
2. **CI** in `.github/workflows/ci.yml`: install, lint, typecheck, test, build — per affected app.
   Add Lighthouse CI later (session 2).
3. **Dead-code confirmation**: run `knip` on the legacy app; record results in the audit.
4. **Claude setup** (see [explainers/claude-setup.md](../explainers/claude-setup.md)):
   - Root `CLAUDE.md`: stack, commands, conventions, where the plan lives. Short (< 150 lines).
   - `apps/photo/CLAUDE.md` and `apps/dev/CLAUDE.md` for app-specific rules.
   - Move brand voice + business rules into a **private** doc (decision pending) and keep only a
     public-safe "brand guidelines" summary in the repo.
   - Delete `.github/agents/*` (Copilot) once replaced; create only the subagents/skills listed in the explainer.
5. **Vercel**: one Vercel project per app with the right root directory. Confirm plan/terms question.

## Done when
- `pnpm dev --filter photo` and `--filter dev` both run "hello world" apps.
- CI is green on a PR.
- CLAUDE.md files exist and the old Copilot agents are removed.
- Live site unaffected.

## Not in scope
Page design, DB schema, marketing.
