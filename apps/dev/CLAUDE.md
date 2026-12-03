# apps/dev: software-engineer portfolio

Oscar's developer portfolio for employers/recruiters. English first.
Brief: `docs/plan/sessions/05-dev-portfolio.md`. Hosting: ADR 0003 (free subdomain).

## Rules
- Content in MDX in this app (case studies, projects). The photography business rebuild is the main
  case study: link to real code, ADRs and CI in this repo.
- Never show private business data: prices, revenue, client names, lead data, ad spend.
  Use ranges or percentages only if Oscar approves.
- Fast and accessible: static pages, minimal client JS, semantic HTML, good Lighthouse scores.
- Shared components come from `@oscarolg/ui`. Don't copy photo-site components in here.

## Commands
`pnpm dev --filter dev` (http://localhost:3001) · `pnpm check --filter dev`
