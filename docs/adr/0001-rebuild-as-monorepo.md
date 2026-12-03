# ADR 0001 — Rebuild in this repo as a monorepo

- **Status:** Accepted (2026-12-03)

## Context
The current Next.js app has dead code, content split across Sanity/JSON/docs, and many one-off
scripts. Oscar also wants a developer portfolio and monorepo experience, without paying for
another domain.

## Decision
Rebuild from a clean app in **this repository**, structured as a pnpm workspaces + Turborepo
monorepo with `apps/photo`, `apps/dev` and shared `packages/*`. The current app keeps serving
production until the new photo app replaces it.

## Consequences
- + Keeps git history, Vercel project and domain; one place for both sites; CV-relevant.
- + Shared UI/config packages; CI only rebuilds what changed.
- − Initial setup (~half a day) and slightly more complex config.
- − Repo will likely be public → private business docs must move out (open question).
