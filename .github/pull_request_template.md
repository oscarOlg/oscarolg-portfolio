## What this changes (plain words)
<!-- 1–3 bullets that Oscar can read on his phone. What a visitor or Oscar would notice. -->

## Try it on your phone
<!-- Vercel preview link for this branch + what to tap or check. "Docs only, no preview" is fine. -->
Preview:
Check:

## Risk to the live site
<!-- Does this touch legacy/ (www.oscarolgphoto.com) or /landing/engagement-giveaway? -->
- [ ] No change to `legacy/` or the giveaway funnel
- [ ] Changes `legacy/`: explain the risk and how it was tested

## After merging
<!-- Anything that must happen next: env vars in Vercel, DB migration, Oscar's input. Or "Nothing". -->

## Checklist
- [ ] `pnpm check` passes (and the `legacy/` build, if touched)
- [ ] No secrets, prices, business figures, client names or contracts (this repo is public)
- [ ] Pilots (highlight film, photo booth) are not visible on the public site
- [ ] ADR added or updated if this changes a decision another workstream relies on
- [ ] `docs/plan/STATUS.md` row updated
- [ ] `/ready-to-merge` verdict posted
