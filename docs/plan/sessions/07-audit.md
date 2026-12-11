# Session A — Audit (process, rules, scope)

**Start with:** "Read `docs/plan/README.md` and `docs/plan/sessions/07-audit.md`, then run `/audit`."

## Goal
Oscar can't watch every session. The auditor checks them for him and tells him in plain words
what's wrong, what's wasted, and what needs his decision.

## What the auditor checks (the "how")
1. **Rules** in `CLAUDE.md`: privacy (no figures, prices, scripts, client data or secrets in the
   public repo, on any branch), the giveaway URL, `legacy/` untouched without Oscar's OK, pilots
   kept off the public site, Conventional Commits, CI green, `/session-wrapup` used.
2. **Decisions recorded**: every decision Oscar made in a session is in an ADR + the Decisions
   table (technical) or his Drive docs (business). It also checks that no session asks him something
   already decided.
3. **Scope and effort**: each session stays inside its brief (`docs/plan/sessions/NN-*.md`). It flags
   work nobody asked for, gold-plating, duplicated work between sessions, long loops on the same
   problem, and features that go beyond "simple and boring beats clever".
4. **Coordination**: branches in sync where they need to be, no two sessions editing the same
   files without a heads-up, `docs/plan/STATUS.md` rows true and current.
5. **Cost**: anything that would cost Oscar money, or touch his accounts, was approved by him.

## What the auditor does NOT do
- It does not review code quality line by line. That is the **review session (R)**: quality,
  security, scalability, maintainability, via `/code-review` and `/ready-to-merge`.
  The auditor reads R's latest findings and checks they were fixed or consciously accepted.
- It does not edit other sessions' branches, merge, or push code. Read-only on their work.
- It does not message a session to change course without Oscar's OK, **except** for an active
  privacy leak or a broken giveaway page: it tells that session and Oscar right away.

## How
- Use the remote-session tools: `list_sessions` (tag `oscarolg-plan`), `list_events` with
  `kinds: ["user","assistant"]` (read only what's needed; transcripts are long), `get_session`.
- Read branches with `git fetch` + `git diff origin/main...origin/<branch>`, and PRs with `gh api`.
- Run `/audit`. It writes one report and one short summary for Oscar.
- Report in `docs/audits/YYYY-MM-DD.md`. It's public, so it has no figures or private content: name
  the session, the file and the rule, never the leaked value.

## Cadence
On demand ("run an audit"), and before a big merge (e.g. the launch PR). Keep it cheap: one
audit should take minutes, not hours.
