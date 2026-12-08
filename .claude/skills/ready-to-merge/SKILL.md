---
name: ready-to-merge
description: Run before Oscar merges a pull request into main. Checks CI, runs a code review, confirms the Vercel preview works (especially the giveaway page), and posts a plain-language summary with a merge / don't-merge verdict on the PR. Does not merge. Usage /ready-to-merge <PR number>
---

# Ready to merge?

Goal: Oscar can decide to merge **from his phone** by reading one comment on the PR. You never merge,
approve, or push to someone else's branch; you report.

## 1. Read the PR
- `gh api repos/oscarOlg/oscarolg-portfolio/pulls/<n>`: title, branch, base must be `main`.
- `gh api repos/oscarOlg/oscarolg-portfolio/pulls/<n>/files?per_page=100`: what changed. Note whether
  it touches `legacy/` (the live site), `packages/db` (migrations), `.github/workflows`, or env vars.
- Check the PR body follows `.github/pull_request_template.md`. Missing sections become findings.

## 2. Checks
- CI on the head commit: `gh api repos/oscarOlg/oscarolg-portfolio/commits/<sha>/check-runs --jq '.check_runs[] | {name, conclusion}'`
  and `.../commits/<sha>/status`. Any failure means **don't merge**.
- Locally, on the PR branch: `pnpm install --frozen-lockfile && pnpm check`.
  If `legacy/` changed: `cd legacy && npm ci && npx tsc --noEmit && npm run build`.

## 3. Review
Run `/code-review` on the PR (effort `high`). Keep only real problems: bugs, security/privacy, anything
that could break the live site or `/landing/engagement-giveaway`, and conflicts with ADRs.
Also check the repo stays public-safe: no secrets, prices, business figures, client names or contracts.

## 4. Preview
Find the branch preview (see `/session-wrapup` step 2). With Playwright (preinstalled), on a phone
viewport (`devices['iPhone 13']`):
- The pages the PR changed load with HTTP 200 and no console errors.
- **If the PR touches the photo site, legacy, or forms:** `/landing/engagement-giveaway` loads and its form
  renders. Don't submit real leads unless Oscar said a test submission is OK.
- Take 1–3 screenshots of what changed, for your own check (don't post them unless asked).

## 5. Post the verdict on the PR
One comment (`gh api -X POST repos/oscarOlg/oscarolg-portfolio/issues/<n>/comments -f body=...`):

```
## Ready to merge? ✅ Yes | ⚠️ Yes, after one fix | ❌ Not yet

**What this changes (plain words):** ...
**Try it on your phone:** <preview link> → <what to check>
**Live site risk:** none | <what and why>
**Checks:** CI ✅/❌ · local check ✅/❌ · review: <n> issues
**Must fix before merging:**
1. <issue>, <file:line>, <which session should fix it>
**Can wait:** <optional, max 3>
**After merging:** <anything Oscar or a session must do, e.g. run DB migration, set env var in Vercel>
```

End the comment with the footer required for GitHub comments in this environment. Then tell Oscar the
verdict in 2–3 lines with the PR link.
