# Workstream status

One row per session. Each session updates its own row with `/session-wrapup`.
The planning session keeps the "Overall" section current. **Public repo:** no prices, business figures
or client names here. Those live in Oscar's Drive (see CLAUDE.md, "Privacy").

_Last full update: 2026-12-08 (planning session)_

## Overall
- **Next milestone:** launch the new photo site (`apps/photo`) in place of `legacy/`.
- **Hosting decided:** photo site → Cloudflare Workers, free plan (ADR 0007). Session 2 adapts it.
- **Blocking launch:** Cloudflare project setup (account, KV + D1 done), prices in `/admin/paquetes`, privacy notice text,
  tracking on the new site, then merging branches 02 + 03 after `/ready-to-merge`.
- **Pilots (not public):** highlight film, editorial photo booth (first pilot at a wedding on 21 Dec 2026).

## Sessions

| # | Workstream | Branch | Status | Last update | Next | Waiting on Oscar | Preview |
|---|---|---|---|---|---|---|---|
| 0 | Planning | `claude/photography-business-portfolio-e04y96` | Active | 2026-12-08 | Relay decisions, keep plan in sync | — | — |
| 1 | Platform & AI setup | `claude/01-platform-setup` | ✅ Done (PR #20 merged) | 2026-12-03 | — | GitHub ruleset target → default branch (if not done) | — |
| 2 | Photo site | `claude/02-photo-site` | PR #23 merged. Privacy notice published (ES/EN, contact by WhatsApp); phone field removed from campaign forms; cookie note in footers; concept giveaway off (P8). Review blockers P1/P4/P5/CF4/P7 in the launch checklist. New PR waiting for Oscar's OK | 2026-12-10 | Measure CPU on first Cloudflare deploy; help with launch prep (checklist) | OK to open the PR; full legal name for the privacy notice; approve DNS move step by step at launch prep | [photo preview](https://oscarolg-photo-git-claude-02-photo-site-oscarolgs-projects.vercel.app) |
| 3 | Backend & admin | `claude/03-backend-admin` | Admin done (leads, packages, galleries + iPad upload, site photos, locations, Sanity import); Neon prod DB up; Cloudflare KV + D1 created (no card, ADR 0007); in PR #23 | 2026-12-09 | "Resultados" dashboard after PR #23 merges; client galleries = phase 2 (ADR 0010) | Merge PR #23, then run the Database workflow; Cloudinary account + secrets | [photo preview](https://oscarolg-photo-git-claude-03-backend-admin-oscarolgs-projects.vercel.app) |
| 4 | Marketing | `claude/04-marketing` | Giveaway process + tracking plan done; skills on branch | 2026-12-07 | `/new-campaign` + `/campaign-report` skills; tracking on new site; PR | Measure next campaign | docs only |
| 5 | Dev portfolio | — | Not started | — | Start after the photo site launches | — | — |
| 6 | Business ops | `claude/06-business-ops` | Packages, pricing, contracts in progress | 2026-12-07 | Privacy notice text; pilot terms for 21 Dec | Photobook cost (Signature reward); confirm booking rewards | docs only |
| R | Code review | `claude/review-2026-12` | First review done (2026-12-04) | 2026-12-04 | Re-review 02 + 03 before merge (`/ready-to-merge`) | — | — |
| A | Audit (process, rules, scope) | `claude/audit` | Starting | 2026-12-09 | First `/audit` of all active sessions | — | docs only |
