# Claude setup — what each piece is and what we keep

## The pieces
| Piece | What it is | Use it for |
|---|---|---|
| `CLAUDE.md` | A file Claude reads automatically at the start of every session in the repo | Facts: stack, commands, conventions, where things live. **Knowledge goes here**, not in agents. |
| Subagent (`.claude/agents/*.md`) | A helper Claude launches with its own instructions and a fresh context | A focused job that produces a result, e.g. "review this page's UX". |
| Skill (`.claude/skills/*/SKILL.md`) | A saved, repeatable procedure you trigger with `/name` | Routines you do often: "add a gallery", "pre-launch check". |
| MCP server | A connector that lets Claude use an outside service | Vercel deploy logs, image service, etc. |
| Scheduled task | A Claude session that runs on a schedule | Weekly site health check, monthly report. |

## Why the current Copilot agents should go
The four files in `.github/agents/` mix **knowledge** (stack, prices, personas) with **roles**.
The knowledge is duplicated and already outdated (prices). Roles like "Business Strategist" don't
need to be agents — a normal session with the right brief does that job better.

## Proposed minimal set (create in session 1, add more only when a need repeats)
**CLAUDE.md files**: root, `apps/photo`, `apps/dev`.

**Subagents (2)**
- `ux-reviewer` — takes screenshots with Playwright and reviews a page against the UX checklist
  from session 2; returns a prioritized list. Read-only.
- `copywriter-es` — writes/edits Spanish (Mexico) copy in brand voice, with English variants; knows
  the banned words and tone rules.

**Skills (start with 2–3)**
- `/add-gallery` — given photos (Drive link or files), create a gallery via the admin API.
- `/prelaunch-check` — build, tests, Lighthouse, broken links, tracking events check.
- `/monthly-report` (later) — from ad CSV + leads table, produce the marketing report.

**MCP**
- Vercel (official) — deployment status and logs.
- Playwright is already available in cloud sessions for screenshots and tests.
- Others only when needed and vetted.
