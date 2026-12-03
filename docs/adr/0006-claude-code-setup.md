# ADR 0006 — Claude Code setup: CLAUDE.md for knowledge, few agents/skills

- **Status:** Accepted (2026-12-03)

## Context
The repo had four GitHub Copilot agents in `.github/agents/` (820 lines). Claude Code doesn't load them,
they copied business knowledge that went stale (prices), and they described personas instead of tasks.
See `docs/plan/explainers/claude-setup.md`.

## Decision
- **Knowledge** goes in `CLAUDE.md` files: root (stack, commands, conventions, live-site rules),
  `apps/photo`, `apps/dev`, `legacy/`. Kept short. They point to docs instead of copying them.
- **Subagents** (`.claude/agents/`): `ux-reviewer` (read-only, screenshots, max 10 prioritized issues)
  and `copywriter-es` (Spanish copy + English variant, no invented facts).
- **Skills** (`.claude/skills/`): `/prelaunch-check`. Added 2026-12-03 at Oscar's request, as reviewed and
  trimmed copies of public skills: `vercel-react-best-practices`, `web-design-guidelines`, `turborepo`
  and `neon-postgres`. Each lists its source commit and local changes. `/add-gallery` comes with the admin API (session 3)
  and `/monthly-report` with the leads table (session 4).
- Brand voice: public-safe summary in `docs/brand/guidelines.md`. Pricing strategy stays out of the repo.
- The Copilot agents are deleted. Their useful parts went to the session 4/6 briefs and the brand doc.
- MCP: the Vercel connector is connected at the account level, so there's no `.mcp.json` in the repo.

## Consequences
- + One source of truth per fact; every session starts with the right context.
- − New agents/skills need a repeated need first, to avoid going back to agent sprawl.
