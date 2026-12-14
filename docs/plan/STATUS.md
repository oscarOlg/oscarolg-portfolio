# Workstream status

One row per session. Each session updates its own row with `/session-wrapup`.
The planning session keeps the "Overall" section current. **Public repo:** no prices, business figures
or client names here. Those live in Oscar's Drive (see CLAUDE.md, "Privacy").

_Last full update: 2026-12-14 (planning session). Summary for Oscar: [docs/overview/](../overview/README.md)_

## Overall
- **Next milestone:** launch the new photo site (`apps/photo`) in place of `legacy/`.
- **Merged:** new site + backend (#23), CI fix + closed-campaign page (#28), ADR 0011 (#29), campaign switch (#30),
  admin login checks (#32), marketing skills (#26).
- **Ready to merge:** #31 (privacy notice, minimal form, Meta-only tracking), #33 (anonymous leads + Resultados).
- **Then for launch:** database job, Cloudinary + photo import, prices in `/admin/paquetes`, Cloudflare deploy,
  Meta Pixel/CAPI test, launch checklist, DNS + domain switch (see the overview).
- **Pilots (not public):** highlight film, editorial photo booth (first pilot at a wedding on 21 Dec 2026).

## Sessions

| # | Workstream | Branch | Status | Last update | Next | Waiting on Oscar | Preview |
|---|---|---|---|---|---|---|---|
| 0 | Planning | `claude/photography-business-portfolio-e04y96` | Active | 2026-12-14 | Relay decisions, keep plan in sync | — | — |
| 1 | Platform & AI setup | `claude/01-platform-setup` | ✅ Done (PR #20 merged) | 2026-12-03 | — | GitHub ruleset target → default branch (if not done) | — |
| 2 | Photo site | `claude/02-photo-site` | Feature-complete; runs on Cloudflare Workers (tested locally, 1.8 MiB < 3 MiB free limit); tracking built; in PR #23 via 03 | 2026-12-08 | Measure CPU on first Cloudflare deploy; help with launch prep (checklist) | Cloudflare account (free); approve DNS move step by step at launch prep; location photos + Sobre mí photos (in admin) | [photo preview](https://oscarolg-photo-git-claude-02-photo-site-oscarolgs-projects.vercel.app) |
| 3 | Backend & admin | `claude/03-backend-admin` | Admin done (leads, packages, galleries + iPad upload, site photos, locations, Sanity import); Neon prod DB up; Cloudflare KV + D1 created (no card, ADR 0007); in PR #23 | 2026-12-09 | "Resultados" dashboard after PR #23 merges; client galleries = phase 2 (ADR 0010) | Merge PR #23, then run the Database workflow; Cloudinary account + secrets | [photo preview](https://oscarolg-photo-git-claude-03-backend-admin-oscarolgs-projects.vercel.app) |
| 4 | Marketing | `claude/04-marketing` | Skills `/new-campaign` + `/campaign-report` done; tracking implemented by 02/03; PR open | 2026-12-09 | Verify Pixel/CAPI/GA4 on a preview with Oscar; review `/admin` Resultados (session 3) | Pixel ID, GA4 ID, CAPI token on the new host; photo booth pilot photos (21 Dec) | docs only |
| 5 | Dev portfolio | — | Not started | — | Start after the photo site launches | — | — |
| 6 | Business ops | `claude/06-business-ops` | Packages, pricing, contracts in progress | 2026-12-07 | Privacy notice text; pilot terms for 21 Dec | Photobook cost (Signature reward); confirm booking rewards | docs only |
| R | Code review | `claude/review-2026-12` | First review done (2026-12-04) | 2026-12-04 | Re-review 02 + 03 before merge (`/ready-to-merge`) | — | — |
| A | Audit (process, rules, scope) | `claude/audit` | Starting | 2026-12-09 | First `/audit` of all active sessions | — | docs only |
