---
name: prelaunch-check
description: Run before merging a release or switching the domain. Builds and tests everything, checks key pages, links, SEO tags and tracking, and returns a go/no-go list. Usage /prelaunch-check [url] (defaults to a local production build of apps/photo).
---

# Pre-launch check

Goal: a short **GO / NO-GO** report. Don't fix anything unless the user asks. Report first.

## 1. Code health
From the repo root:
```
pnpm install --frozen-lockfile
pnpm check
```
Any failure means NO-GO. Quote the failing task and the first error.
If `legacy/` changed on this branch, also run `cd legacy && npm ci && npx tsc --noEmit && npm run build`.

## 2. Target URL
Use the URL argument if given (e.g. a Vercel preview). Otherwise:
`pnpm --filter photo build && pnpm --filter photo start` in the background, then use http://localhost:3000.

## 3. Pages that must work (HTTP 200, no console errors)
- `/` (and `/es`, `/en` once i18n exists)
- **`/landing/engagement-giveaway`**: Meta ads point here. It must load and its form must work.
- Every URL in the sitemap (`/sitemap.xml`) if one exists.
Use Playwright (preinstalled, `require('playwright')`). Don't install it.

## 4. Links
Crawl internal links from `/` (same origin, depth 2). Report any 4xx/5xx. Also check that WhatsApp links
(`wa.me`) have a pre-filled message.

## 5. SEO basics (per page above)
Unique `<title>` and meta description, one `h1`, `lang` attribute, canonical, hreflang es↔en,
OG image, `robots` not set to noindex on public pages (and set to noindex on `/admin`).

## 6. Tracking
Load the giveaway page, submit a test lead only if the user said a test submission is OK, and confirm:
- Meta Pixel `PageView` fires (network request to `facebook.com/tr`).
- Lead event fires on submit, and (once session 3/4 ship it) the lead appears in the DB and the CAPI call returns 200.
If you can't verify something, list it as "not verified", never as passing.

## 7. Lighthouse (mobile)
If `lighthouse` is available, run it on `/` and the giveaway page with Chrome at
`/opt/pw-browsers/chromium` (`--headless --no-sandbox`). Report Performance / Accessibility / SEO.
Target ≥ 90 for each. Lower is a warning, not a NO-GO.

## Output
```
Pre-launch check: <url> (<date>)
Verdict: GO | NO-GO
Blocking: ...
Warnings: ...
Not verified: ...
```
