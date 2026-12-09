# legacy/: the live site (www.oscarolgphoto.com)

This is the site that is online now. It will be replaced by `apps/photo`.

- **Only fix bugs and update content here.** New features go in `apps/photo`.
- Uses **npm** (its own `package-lock.json`), not pnpm. It's not part of the workspace.
- Vercel builds this folder (Root Directory `legacy`, commands in `vercel.json`).
- `/landing/engagement-giveaway` is linked from Meta ads. Don't break it.
- Content comes from Sanity (env vars in Vercel; locally `.env.local`). The `scripts/*.mjs` upload/seed
  scripts still work but are being retired. Don't add new ones.
- Before you push a change: `npm ci && npx tsc --noEmit && npm run build`.
- Known debt (not being fixed): 28 lint errors, 1 failing test (`sanity.test.ts › getImageUrl`),
  dead code listed in `docs/plan/audit-current-site.md`.
- `README.md` in this folder describes the old setup and is kept for reference.
