---
name: audit
description: Audit the other Claude sessions on this project for rule breaks, unrecorded decisions, scope creep, duplicated or wasted work and stale status, then report to Oscar in plain words. Read-only on other sessions. Usage /audit [session number or "all"] (default all active sessions).
---

# /audit

Brief: `docs/plan/sessions/07-audit.md`. Read it first.

## 1. Gather (keep it cheap)
- `list_sessions` with `tags: ["oscarolg-plan"]` (and `mine: true`). Skip archived sessions, and
  sessions with no activity since the last report in `docs/audits/`.
- For each session to audit:
  - `list_events` with `kinds: ["user","assistant"]`, `limit: 100`, newest page only unless something
    needs more context. Note Oscar's decisions (his own messages and AskUserQuestion answers).
  - `git fetch origin <branch>` and `git diff --stat origin/main...origin/<branch>`, plus
    `git log --oneline origin/main..origin/<branch>`.
  - Its row in `docs/plan/STATUS.md` and its brief `docs/plan/sessions/NN-*.md`.
- The review session's latest findings (`docs/reviews/` on its branch, or its PR comments).

## 2. Check
For each session, answer briefly:
| Check | How |
|---|---|
| Privacy | `git diff origin/main...origin/<branch>` grep for MXN, $, prices, phone numbers, emails, tokens, client names. gitleaks runs in CI too. |
| Live site | Any change under `legacy/`? Approved by Oscar? `/landing/engagement-giveaway` still exists in `apps/photo`? |
| Pilots | Highlight film / photo booth visible on public pages or packages? |
| Decisions | Each decision Oscar made → in an ADR/Decisions table or Drive? Questions asked twice? |
| Scope | Work outside the brief, or not asked for? Bigger than needed? Duplicates another session? |
| Effort | Long loops, repeated failed attempts, many restarts on one problem? |
| Status | STATUS row matches reality (branch, next step, waiting on Oscar, preview link)? |
| Review follow-up | R's findings fixed, or accepted by Oscar? |
| Cost / accounts | Any paid service, account change or DNS change without Oscar's OK? |

Only report real findings, with evidence (commit, file, message time). No speculation.

## 3. Report
- Write `docs/audits/YYYY-MM-DD.md`: a table per session (✅ / ⚠️ / ❌ per check) + findings list.
  No figures, prices or leaked values. Point to the file and line instead.
- Commit on your branch (`docs: audit YYYY-MM-DD`), push, and bundle it into your next PR. Don't open a PR
  for the report alone unless something is ❌.
- Message the planning session (`send_message`) with the findings that need coordination.
- Send the summary below to the planning session. It passes it to Oscar unchanged, under "Audit".
- Urgent only (privacy leak, giveaway broken): also message the responsible session right away.

## 4. Summary for Oscar (phone-friendly)
```
Audit <date>: <n> sessions checked
❌ Must fix: …            (or "nothing")
⚠️ Worth a look: …
💸 Wasted / extra work: …
✅ All good: <sessions>
Waiting on you: … (or "Nothing waiting on you")
```
