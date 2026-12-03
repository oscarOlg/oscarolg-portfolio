# ADR 0002 — Content & media: Postgres + Cloudinary + own admin (drop Sanity)

- **Status:** Proposed — confirm in session 3

## Context
Sanity was hard to manage mostly because of the upload/seed scripts and an unclear schema, not
Sanity itself. Photo workflow: Lightroom (iPad/PC) → export → Pixieset for clients; Google Drive
for collaborations. Oscar wants to update content from the iPad or ask Claude to do it, and wants
full-stack experience.

## Options considered
1. **Keep Sanity, redesign schema** — least code; dashboard included; less learning value; still a
   third place for data.
2. **Files in repo + Cloudinary** — simplest; but every photo change is a commit (bad on iPad).
3. **Postgres + Cloudinary + own `/admin`** — most work; best iPad workflow; strongest full-stack showcase.

## Decision (proposed)
Option 3. Page copy stays in repo files; galleries, testimonials, packages and leads live in
Postgres (Neon) managed through `/admin`; images in Cloudinary. Pixieset stays for client delivery.

## Consequences
- + One workflow, no scripts; Claude can use the admin API; leads stored.
- − We build and maintain the admin (auth, upload UI). Mitigation: keep it minimal.
- To verify: current free-tier limits of Neon and Cloudinary; Vercel plan for commercial use.
