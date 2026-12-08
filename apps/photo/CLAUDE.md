# apps/photo: new photography site

Replaces `legacy/` at launch (phase 3). Until then it's not deployed to www.oscarolgphoto.com.
Brief: `docs/plan/sessions/02-photo-site.md` (UX) and `03-backend-admin.md` (admin, DB, media).

## Rules
- **Bilingual by URL**: Spanish at the root (`/bodas`), English under `/en/...` (next-intl
  `localePrefix: "as-needed"`, see `docs/plan/ux-review.md`), with hreflang.
  Never switch language only on the client. Google must see both versions.
- **Server-render public pages.** Client components only for interactive pieces (lightbox, forms).
- **The campaign system replaces `/landing/engagement-giveaway`.** New campaigns (portrait minis, XV años,
  San Valentín…) are a new config entry, not new code. The old URL must keep working (redirect or
  same path) at launch.
- **Every lead is stored**: Server Action → DB → Meta Conversions API → WhatsApp handoff.
  Don't send leads only to WhatsApp.
- Images come from Cloudinary (ADR 0002). Use `next/image` with explicit sizes. No raw `<img>`.
- Client galleries stay on Pixieset. Don't rebuild them.
- Copy: Spanish first, tone in `docs/brand/guidelines.md`. Use the `copywriter-es` subagent for new copy.
- `/admin` is private (single admin user) and must never be indexed.

## Hosting & launch
- Cloudflare Workers (free plan) via OpenNext: `pnpm cf:build`, `pnpm cf:preview` (local, port 8787).
  Keep request middleware in `src/middleware.ts` (edge), not `proxy.ts`: the adapter's Node middleware
  breaks on cookies. Keep the worker under 3 MiB gzip (CI checks it). `NEXT_PUBLIC_*` are build-time vars.
- Indexing is off until `SITE_INDEXING=on` (Cloudflare production build variable, read at build time). Steps and rollback:
  `docs/plan/launch-checklist.md`. Old-site redirects live in `next.config.ts`.

## Checks before a PR
`pnpm check --filter photo`. For visible changes, also run the `ux-reviewer` subagent on mobile width.

## Commands
`pnpm dev --filter photo` (http://localhost:3000) · `pnpm test --filter photo`
