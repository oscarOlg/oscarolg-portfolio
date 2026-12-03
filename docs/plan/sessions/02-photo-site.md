# Session 2 — Photography site: UX & rebuild

**Start with:** "Read `docs/plan/README.md` and `docs/plan/sessions/02-photo-site.md`, then let's start with the UX review."

## Goal
A fast, bilingual, mobile-first site that turns visitors into WhatsApp conversations for
weddings **and** gives portrait clients something they can buy.

## Step 1 — UX review (before any code)
- Screenshot the live site on mobile and desktop (Playwright); review against a checklist:
  first-screen clarity (who/where/what), photo-first layout, social proof near CTAs, one primary
  CTA per page, price signalling, load speed, accessibility (contrast, alt text, tap targets).
- Look at what effective wedding and portrait photographer sites do (patterns, not copies).
- Output: `docs/plan/ux-review.md` with findings + a proposed sitemap and page wireframes (text).

## Step 2 — Information architecture (starting proposal, to validate in step 1)
```
/es (default) and /en
├── Home            hero photo + promise + 3 best weddings + testimonial + CTA
├── Bodas/Weddings  experience, process, featured galleries, "desde $X", FAQ, CTA → guide
├── Retratos/Portraits  fixed-price sessions (XV, graduación, pareja, familia) → book/WhatsApp
├── Historias/Stories   real weddings (one page per wedding, venue names → local SEO)
├── Sobre mí/About
└── Contacto        short form → stored lead → WhatsApp
Private: /guia (investment guide, link sent via WhatsApp)
```

## Step 3 — Build in `apps/photo`
- Server components by default; client components only for interactivity (lightbox, form).
- next-intl with `/es` and `/en` routes, hreflang, sitemap, schema.org (LocalBusiness, Service, FAQ).
- Images from Cloudinary via `next/image` loader (contract agreed with session 3).
- Design tokens and shared components in `packages/ui`.
- Performance budget: LCP < 2.5s on mobile, Lighthouse ≥ 90 in all categories; add Lighthouse CI.
- Tests: Vitest for logic, Playwright for the lead flow.

## Campaign landing pages (top priority — this is the funnel that books weddings)
- Rebuild `/landing/[slug]` as a reusable template: hero, story/offer, social proof, form,
  WhatsApp handoff. Each dynamic = one config/DB record (copy, images, form fields, dates, prize).
- Keep `/landing/engagement-giveaway` at the **same URL** (live ads point to it).
- Form submits to the server first (entry stored), then opens WhatsApp.
- Note: the current form asks for budget, which contradicts the "never ask budget" rule — decide
  with session 4 whether to keep it (it may help qualify giveaway entries).

## Step 4 — Launch
- Redirect old URLs (`/services`, `/portfolio/weddings`, `/landing/*` …) to new ones.
- Verify pixel/CAPI events with session 4 before switching the domain.

## Done when
New site is live on the domain, old URLs redirect, Lighthouse ≥ 90, lead flow tested end to end.
