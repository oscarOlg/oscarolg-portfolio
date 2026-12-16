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
| 2 | Photo site | `claude/02-photo-site` | PR #23 merged. PR #31 (main merged in, ready): privacy notice (ES/EN, WhatsApp contact, Oscar's name), no phone field, new giveaway questions (wantsOscar, weddingType, callTime), cookie note, GA4 removed, CAPI without name/phone or token in URL (ADR 0011). Review blockers in launch checklist | 2026-12-16 | Measure CPU on first Cloudflare deploy; help with launch prep (checklist) | Merge PR #31; approve DNS move step by step at launch prep | [photo preview](https://oscarolg-photo-git-claude-02-photo-site-oscarolgs-projects.vercel.app) |
| 3 | Backend & admin | `claude/03-lead-metrics` | #23, #28 (CI + closed-campaign page), #30 (campaign switch), #32 (admin login checks) merged. PR #33 open, ✅ ready: anonymous leads with WhatsApp code (ADR 0011), Resultados, bookings back to Meta | 2026-12-11 | After #33: client galleries = phase 2 (ADR 0010); help with launch checklist 7–7c | Merge #33, then run the Database workflow from main; optional GitHub "production" environment for the DB secret; Cloudinary account + secrets | [photo preview](https://oscarolg-photo-git-claude-03-lead-metrics-oscarolgs-projects.vercel.app) |
| 4 | Marketing | `claude/04-marketing` | Skills `/new-campaign` + `/campaign-report` done; tracking implemented by 02/03; PR open | 2026-12-09 | Verify Pixel/CAPI/GA4 on a preview with Oscar; review `/admin` Resultados (session 3) | Pixel ID, GA4 ID, CAPI token on the new host; photo booth pilot photos (21 Dec) | docs only |
| 5 | Dev portfolio | — | Not started | — | Start after the photo site launches | — | — |
| 6 | Business ops | `claude/06-business-ops` | Packages, pricing, contracts in progress | 2026-12-07 | Privacy notice text; pilot terms for 21 Dec | Photobook cost (Signature reward); confirm booking rewards | docs only |
| R | Code review | `claude/review-2026-12` | First review done (2026-12-04) | 2026-12-04 | Re-review 02 + 03 before merge (`/ready-to-merge`) | — | — |
| A | Audit (process, rules, scope) | `claude/audit` | Starting | 2026-12-09 | First `/audit` of all active sessions | — | docs only |
