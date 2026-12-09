# oscarolg-portfolio

Monorepo for **Oscar Olg Photography** (weddings and portraits, Ciudad Juárez / El Paso) and
Oscar's software-engineer portfolio.

| Path | What |
|---|---|
| `apps/photo` | New photography site (Next.js 16), in development |
| `apps/dev` | Developer portfolio (Next.js 16) |
| `packages/ui` · `config` · `db` | Shared components, presets, database |
| `legacy/` | The current live site, www.oscarolgphoto.com, until `apps/photo` replaces it |
| `docs/plan` · `docs/adr` | Plan, session briefs, architecture decisions |

```bash
pnpm install
pnpm dev --filter photo   # http://localhost:3000
pnpm dev --filter dev     # http://localhost:3001
pnpm check                # lint + typecheck + test + build
```

Stack: pnpm workspaces · Turborepo · Next.js 16 / React 19 · Tailwind v4 · Vitest · GitHub Actions · Vercel.
See [`docs/plan/README.md`](docs/plan/README.md) for the full plan.
