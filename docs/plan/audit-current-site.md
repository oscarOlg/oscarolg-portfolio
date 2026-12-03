# Audit of the current site (Dec 2026)

Purpose: know what to keep and what to leave behind in the rebuild.

## Unused code (never imported by any page)

Found by tracing imports with grep (a dedicated tool like `knip` should confirm in session 1).

**Files**
- `src/config/component-registry.ts`
- `src/app/components/FloatingWhatsAppCTA.tsx`, `FAQSchema.tsx`, `AboutSection.tsx`, `HomepageTestimonialStrip.tsx`
- `src/app/services/components/PackagesShowcase.tsx`, `AccordionItem.tsx`, `ServicePackageTemplate.tsx` (463 lines + 161 lines of tests)
- `src/app/portfolio/components/PortfolioNav.tsx`, `ImageSkeleton.tsx`, `FloatingCTA.tsx`
- `src/app/contact/components/QuickMessageBox.tsx`
- `src/lib/pricing.ts`, `src/lib/sanity-queries.ts`

**Functions**
- `src/lib/sanity.ts` (713 lines): `getPortfolioImages`, `getPortfolioImageBySlug`, `getPortfolioImageByOrder`,
  `getFeaturedPortfolioImages`, `getServicePackages`, `getServiceConfigs`, `getHomepageContent`,
  `getTestimonials`, `getFeaturedTestimonials`, `getServiceThumbnails`
- `src/lib/analytics.ts` (500 lines): `trackGA4Event`, `trackPixelEvent`, `trackConversion`,
  `trackLeadFormMessageCopied`, `trackPageScrollMilestone`, `enableAnalyticsDebug`

## Structural problems

| Problem | Effect |
|---|---|
| Content in 4+ places (Sanity, `config/*.json`, `i18n/*.json`, `.github/*.md`) | Prices disagree (rules doc says 7,000/10,500/14,500; latest commit changed them). Agents read stale data. |
| 13 scripts in `scripts/` for upload/seed/patch/translate | Hard to remember; the real reason Sanity felt unmanageable. |
| Client-side language switch (`LanguageContext`, 35 client components) | English invisible to Google; heavier JS; no hreflang. |
| EmailJS from the browser | Keys exposed in the client; leads not stored. |
| Pixel only in browser | Lost conversions (iOS, ad blockers) → weaker ad optimization. |
| Business strategy docs inside `.github/` | Would be public if repo goes public. |
| No CI | Nothing checks changes before deploy. |

## Worth keeping (port to the new app)

- Brand: Playfair Display + Lato, color tokens in `globals.css`, the "zero stress" positioning.
- Copy in `src/i18n/es.json` / `en.json` (review, don't copy blindly).
- WhatsApp handoff logic (`src/lib/whatsapp.ts`).
- Schema.org markup idea (`SchemaMarkup.tsx`) — redo it server-side.
- Private investment guide page concept (`/private-investment-guide`).
- Wedding package content (`src/config/wedding-packages.json`) — after prices are confirmed.
- Analytics event naming from `src/lib/analytics.ts` (only the events actually used).
- Lessons in `memories/session/*.md`.

## UX — to be reviewed in session 2

Not yet audited against best practices. Session 2 starts with a screenshot-based review of the
live site (mobile first) and a comparison with what works for wedding/portrait photographers.
