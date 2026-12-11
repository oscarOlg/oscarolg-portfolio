---
name: session-wrapup
description: Run at the end of a piece of work in any session. Pushes the branch, finds the Vercel preview link, updates this workstream's row in docs/plan/STATUS.md, and writes Oscar a short phone-friendly summary that ends with what's waiting on him. Usage /session-wrapup
---

# Session wrap-up

Goal: Oscar knows what changed, can open it on his phone, and knows what he has to do, without reading code.

## 1. Make sure the work is saved
- `pnpm check` passes for what you touched (or say clearly what fails and why).
- Commit (Conventional Commits) and push your branch: `git push -u origin <branch>`.
- **No business figures, prices, client names or secrets** in what you push (repo is public, see CLAUDE.md).

## 2. Find the preview link
Vercel gives each branch a stable URL that always shows its latest build:

| App | Stable branch URL |
|---|---|
| Photo site (`apps/photo`) | `https://oscarolg-photo-git-<branch>-oscarolgs-projects.vercel.app` |
| Dev portfolio (`apps/dev`) | `https://oscarolg-dev-git-<branch>-oscarolgs-projects.vercel.app` |
| Live site code (`legacy/`) | `https://oscarolg-portfolio-git-<branch>-oscarolgs-projects.vercel.app` |

`<branch>` is the branch name with `/` replaced by `-`, for example `claude/02-photo-site` →
`oscarolg-photo-git-claude-02-photo-site-oscarolgs-projects.vercel.app`. Very long branch names are shortened
by Vercel, so confirm the link instead of guessing:
- If the Vercel connector is available: `list_deployments` for the project with `branch=<branch>`, then
  read `alias` from `get_deployment`.
- Otherwise: `gh api repos/oscarOlg/oscarolg-portfolio/commits/<sha>/status --jq '.statuses[] | {context, state, target_url}'`
  shows each Vercel build's state and dashboard link.

Wait for the build to be `READY`/`success`. If it failed, say so and give the first error. Never send a
link you haven't confirmed. If the branch changed only docs, say "no preview needed".

## 3. Update `docs/plan/STATUS.md`
Edit only your workstream's row: **Status**, **Last update** (date), **Next**, **Waiting on Oscar**,
**Preview**. Keep each cell short. Commit it with your work (`docs: update status`).

## 4. Send the summary to the planning session
Oscar doesn't read every session: the planning session (see CLAUDE.md, "Reporting") passes it on.
Send it with `send_message` to the planning session. Also show it in your own chat. Use this shape, in plain language, under ~15 lines:

```
**Done:** <1–3 bullets, what he would notice, not file names>
**Try it:** <preview link> → <what to tap/check, e.g. "open Bodas, send the giveaway form">
**Risk to the live site:** none | <one line>
**Waiting on you:**
1. <decision or input, with the options if any>
(or "Nothing waiting on you")
**Next:** <what this session does next>
```

If another session needs to know something, say which one and what. The planning session relays it.
