# Claude setup: sessions, skills, agents and instruction files

_As of 2026-12-14. Background: [docs/plan/explainers/claude-setup.md](../plan/explainers/claude-setup.md)
and ADR 0006._

## Instruction files (read automatically by every session)

| File | Purpose |
|---|---|
| [`CLAUDE.md`](../../CLAUDE.md) | The house rules: layout, commands, live-site safety, conventions, working with Oscar, one inbox, privacy, the helper list |
| `apps/photo/CLAUDE.md`, `apps/dev/CLAUDE.md`, `legacy/CLAUDE.md` | Rules for that part of the repo |
| [`docs/plan/README.md`](../plan/README.md) | Master plan, the giveaway funnel, the Decisions table |
| [`docs/plan/sessions/NN-*.md`](../plan/sessions/) | One brief per session (01–07) |
| [`docs/plan/STATUS.md`](../plan/STATUS.md) | One status row per session |
| [`docs/plan/launch-checklist.md`](../plan/launch-checklist.md) | Every step to switch the domain to the new site, with rollback |
| [`docs/adr/`](../adr/) | 11 architecture decisions (0001–0011) |
| [`docs/brand/guidelines.md`](../brand/guidelines.md) | Public brand voice and tone |
| [`.github/pull_request_template.md`](../../.github/pull_request_template.md) | Every PR: what changes, try it on your phone, risk to the live site |

## Skills (`.claude/skills/`, run as `/name`)

### Made for this project
| Skill | When | What it does |
|---|---|---|
| `/session-wrapup` | End of any piece of work | Push, find the preview link, update STATUS, send the plain summary to planning |
| `/ready-to-merge` | Before Oscar merges a PR | CI, code review, phone-sized preview check (giveaway page included), ✅/⚠️/❌ comment on the PR. Never merges. |
| `/prelaunch-check` | Before a release or the domain switch | Build, tests, key pages, links, SEO tags, tracking; go/no-go list |
| `/audit` | Audit session, on demand | Checks sessions for rule breaks, unrecorded decisions, scope creep, wasted work, stale status |
| `/new-campaign` | Planning a giveaway or seasonal dynamic | Campaign config (es/en), Meta ad copy, WhatsApp sequence with the lead code, pre-launch checklist |
| `/campaign-report` | After a campaign | Funnel conversion and cost per booking from Meta + Resultados; results go **only** to Drive |

### Vendored (copied in, reviewed, source commit noted in each file)
| Skill | Use |
|---|---|
| `vercel-react-best-practices` | React/Next.js performance rules |
| `web-design-guidelines` | Accessibility/UX review (project overrides at the end) |
| `turborepo` | `turbo.json`, workspace scripts, CI |
| `neon-postgres` | Database work (read its "Project rules" first) |
| `copywriting` | Page and ad copy; used by `/new-campaign` |
| `seo-audit` | SEO checks for launch and local SEO |
| `marketing-psychology` | Honest persuasion and offer framing |

Rule: never auto-install skills from the internet; update vendored copies on purpose and review the diff.

## Subagents (`.claude/agents/`)
| Agent | What it does |
|---|---|
| `ux-reviewer` | Screenshots one page and returns a prioritized UX/accessibility/mobile list. Read-only. |
| `copywriter-es` | Spanish (Mexico) copy in Oscar's voice, with an English variant |

## Automations (`.github/workflows/`)
| Workflow | What it does |
|---|---|
| CI | Lint, typecheck, tests and build for affected apps/packages (Turborepo) |
| Secret scan | gitleaks on every PR and push to main |
| Photo Lighthouse | Fails PRs on accessibility < 90 or layout shift > 0.1 |
| Photo Cloudflare | Fails PRs if the Worker would exceed the free plan's size limit |
| Legacy | Builds the live site (`legacy/`); lint/tests non-blocking |
| Database (migrate + seed) | Manual, main only: applies DB migrations and refreshes campaign/location data |

## Connected services (used by sessions, with Oscar's accounts)
GitHub, Vercel, Google Drive/Docs/Sheets, Gmail, Google Calendar. Cloudflare and Neon are accessed with
keys Oscar saved for the sessions that need them. Business docs are read from Drive and never copied here.
