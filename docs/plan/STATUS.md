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
| 2 | Photo site | `claude/02-photo-site` | Feature-complete; runs on Cloudflare Workers (tested locally, 1.8 MiB < 3 MiB free limit); tracking built; in PR #23 via 03 | 2026-12-08 | Measure CPU on first Cloudflare deploy; help with launch prep (checklist) | Cloudflare account (free); approve DNS move step by step at launch prep; location photos + Sobre mí photos (in admin) | [photo preview](https://oscarolg-photo-git-claude-02-photo-site-oscarolgs-projects.vercel.app) |
| 3 | Backend & admin | `claude/03-backend-admin` | Admin done (leads, packages, galleries + iPad upload, site photos, locations, Sanity import); Neon prod DB up; Cloudflare KV + D1 created (no card, ADR 0007); in PR #23 | 2026-12-09 | "Resultados" dashboard after PR #23 merges; client galleries = phase 2 (ADR 0010) | Merge PR #23, then run the Database workflow; Cloudinary account + secrets | [photo preview](https://oscarolg-photo-git-claude-03-backend-admin-oscarolgs-projects.vercel.app) |
| 4 | Marketing | `claude/04-marketing` | Giveaway process + tracking plan done; skills on branch | 2026-12-07 | `/new-campaign` + `/campaign-report` skills; tracking on new site; PR | Measure next campaign | docs only |
| 5 | Dev portfolio | — | Not started | — | Start after the photo site launches | — | — |
| 6 | Business ops | `claude/06-business-ops` | Drafts in Drive: pricing proposal, wedding contract v2, editorial booth terms + free pilot agreement (21 Dec), short privacy notice ES/EN (ready for the site once 2 blanks are filled) | 2026-12-10 | Finish pricing decisions; privacy notice handed to session 2 | Nothing for the privacy notice (final text sent to session 2); photobook cost; website: fixed packages vs builder (with session 4) | docs only |
| R | Code review | `claude/review-2026-12` | First review done (2026-12-04) | 2026-12-04 | Re-review 02 + 03 before merge (`/ready-to-merge`) | — | — |
| A | Audit (process, rules, scope) | `claude/audit` | Starting | 2026-12-09 | First `/audit` of all active sessions | — | docs only |
