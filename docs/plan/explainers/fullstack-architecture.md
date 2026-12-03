# Full-stack architecture choices — explained

## "Do I need a separate Node backend (Express/NestJS)?"
Not for this project. Next.js **Server Actions** and **Route Handlers** *are* Node.js code running
on the server: validation, database access, calling Meta's API, auth. That's backend work and it
counts as full stack on a CV.

A separate NestJS API would mean a second service to host (usually not free), CORS, two deploys
— real cost for one person with no user-facing benefit.
If you later want NestJS on your CV again, a good option is a small `apps/api` in the monorepo
for something truly separate (e.g. a scheduled job that sends follow-up reminders).

## "A free database for image handling"
Databases don't store images well. The standard pattern:
- **Images** → an image service/storage (Cloudinary). It stores the file and gives resized,
  compressed versions per device.
- **Database** → the *information about* the images: which gallery, order, caption, alt text,
  Cloudinary ID. Postgres (Neon free tier) + Drizzle ORM.

## "A CMS for text"
A CMS is worth it when non-developers edit text often. Here:
- Page copy changes rarely and you (or Claude) are developers → plain files in the repo
  (JSON/MDX). Versioned, reviewable, zero cost.
- Things you change often from your phone (galleries, testimonials, prices, leads) → your own
  `/admin`. This is exactly the part that teaches you full stack.

## What this gives your CV
Monorepo (pnpm + Turborepo) · Next.js App Router · Server Actions · PostgreSQL + Drizzle
migrations · Auth · file upload pipeline · third-party API integration (Meta CAPI, Cloudinary) ·
CI/CD with GitHub Actions · E2E tests with Playwright · i18n/SEO · performance budgets.
