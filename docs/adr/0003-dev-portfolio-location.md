# ADR 0003 — Dev portfolio as `apps/dev` on a free subdomain

- **Status:** Proposed — confirm domain in session 5

## Context
Oscar doesn't want to pay for another domain, prefers a separate site from the photography one,
and wants monorepo experience.

## Decision
The dev portfolio is `apps/dev` in the monorepo, deployed as its own Vercel project on either a
subdomain of the existing photography domain (e.g. `dev.<domain>`) or a free `*.vercel.app` URL.

## Consequences
- + No extra cost; separate audience and navigation; shares UI packages.
- − A subdomain links the two brands — acceptable since the photography platform is the main case study.
