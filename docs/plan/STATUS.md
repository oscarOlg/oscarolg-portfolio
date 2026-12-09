# Workstream status

One row per session. Each session updates its own row with `/session-wrapup`.
The planning session keeps the "Overall" section current. **Public repo:** no prices, business figures
or client names here. Those live in Oscar's Drive (see CLAUDE.md, "Privacy").

_Last full update: 2026-12-08 (planning session)_

## Overall
- **Next milestone:** launch the new photo site (`apps/photo`) in place of `legacy/`.
- **Hosting decided:** photo site → Cloudflare Workers, free plan (ADR 0007). Session 2 adapts it.
- **Blocking launch:** Cloudflare adaptation + account, prices in `/admin/paquetes`, privacy notice text,
  tracking on the new site, then merging branches 02 + 03 after `/ready-to-merge`.
- **Pilots (not public):** highlight film, editorial photo booth (first pilot at a wedding on 21 Dec 2026).

## Sessions

| # | Workstream | Branch | Status | Last update | Next | Waiting on Oscar | Preview |
|---|---|---|---|---|---|---|---|
| 0 | Planning | `claude/photography-business-portfolio-e04y96` | Active | 2026-12-08 | Relay decisions, keep plan in sync | — | — |
| 1 | Platform & AI setup | `claude/01-platform-setup` | ✅ Done (PR #20 merged) | 2026-12-03 | — | GitHub ruleset target → default branch (if not done) | — |
| 2 | Photo site | `claude/02-photo-site` | Feature-complete for launch | 2026-12-07 | Adapt `apps/photo` to Cloudflare (ADR 0007), update launch checklist | Cloudflare account (free); locations list (if still open) | [photo preview](https://oscarolg-photo-git-claude-02-photo-site-oscarolgs-projects.vercel.app) |
| 3 | Backend & admin | `claude/03-backend-admin` | In progress, in sync with 02 | 2026-12-04 | Leads/campaigns, then site galleries; client galleries = phase 2 (ADR 0010) | Prices in `/admin/paquetes`; Cloudflare account when phase 2 starts | [photo preview](https://oscarolg-photo-git-claude-03-backend-admin-oscarolgs-projects.vercel.app) |
| 4 | Marketing | `claude/04-marketing` | Giveaway process + tracking plan done; skills on branch | 2026-12-07 | `/new-campaign` + `/campaign-report` skills; tracking on new site; PR | Measure next campaign | docs only |
| 5 | Dev portfolio | — | Not started | — | Start after the photo site launches | — | — |
| 6 | Business ops | `claude/06-business-ops` | Packages, pricing, contracts in progress | 2026-12-07 | Privacy notice text; pilot terms for 21 Dec | Photobook cost (Signature reward); confirm booking rewards | docs only |
| R | Code review | `claude/review-2026-12` | First review done (2026-12-04) | 2026-12-04 | Re-review 02 + 03 before merge (`/ready-to-merge`) | — | — |
| A | Audit (process, rules, scope) | `claude/audit` | First audit done (`docs/audits/2026-12-09.md`) | 2026-12-09 | Re-audit before the launch PR | — | docs only |
