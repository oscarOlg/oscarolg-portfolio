---
name: new-campaign
description: Plan a new giveaway or seasonal dynamic (engagement giveaway, concept session, portrait minis, XV años, San Valentín…). Produces the /landing/[slug] campaign config (es/en), 3–5 Meta ad copy variants, the WhatsApp message sequence and a pre-launch checklist. Usage /new-campaign <type and goal> <dates> <prize or offer>.
---

# New campaign

Oscar runs a dynamic about every 2 months. Never run two paid campaigns at the same time:
they alternate cycles.

## Input (ask for whatever is missing, in one message)
1. **Type and goal**: e.g. engagement giveaway → wedding bookings; portrait minis → paid sessions.
2. **Dates**: ad start, entries close, when winners are told, session window.
3. **Prize or offer**: what they get, value shown publicly (if any), number of winners or spots,
   where sessions happen.
4. Photos to use (Cloudinary IDs or gallery names), if Oscar already picked them.

## Read first
- `docs/brand/guidelines.md`: voice, *ustedes*, word choices, never pushy.
- Session 2's campaign format: an existing fixture in `apps/photo/src/content/campaigns/*.json`
  and the types in `packages/db` (`CampaignRecord`, field kinds). Copy that shape exactly.
- Private (Google Drive, **never copy into the repo**): "Marketing – Proceso dinámica (playbook +
  plantillas WhatsApp)" and "Marketing – Registro de decisiones" in
  `Recursos para negocio / Estrategia y docs del sitio (antes en GitHub)`.
- Use the `copywriting` skill for all copy, and `marketing-psychology` only for honest scarcity
  (real number of spots, real deadline).

## Rules
- **Pilots stay out of public copy**: no highlight film / video and no photo booth offers until Oscar
  says they're launched. The optional `videoInterest` question is fine: it measures demand.
- No invented claims, numbers or testimonials. Missing proof → `[NEED: …]`.
- A budget question is allowed **only** on giveaway forms (Oscar's exception), as ranges with
  "Aún no lo sabemos" first. Never on other forms.
- Prices and package details are not written in the landing copy unless Oscar asks.
- Spanish first; English adapted, not translated word for word.

## Procedure
1. Confirm the input and pick a `slug` (short, Spanish, kebab-case) and `type`
   (`giveaway`, `mini-session`, `service`…).
2. **Campaign config**: a JSON file in the fixture shape: `copy.es` / `copy.en` (metaTitle,
   metaDescription, eyebrow, title, intro, prize, cta, steps, formTitle, formIntro, about, rules),
   `coreFields`, `fields` (keep `hasPhotographer`, plus `budget` for giveaways, and the optional
   `videoInterest` last for wedding campaigns), `whatsappTemplate` with `{details}` (it carries the lead code; the form asks for no name or phone, ADR 0011),
   `startsAt`/`endsAt`, `active: false` until launch. Images: leave placeholders if not given.
   Deliver it as a file for session 2 or `/admin`; don't merge it yourself.
3. **Meta ads**: 3–5 variants, each a different angle (story, scarcity of spots, the session
   experience, the couple's outcome…). Primary text ≤ 125 visible characters for the hook,
   headline ≤ 40, description ≤ 30. Show character counts. Spanish, and one English variant
   only if Oscar targets El Paso. Each variant has a one-line test hypothesis.
4. **WhatsApp sequence**: adapt the Drive playbook templates (greeting line for this campaign,
   congratulations with 72 h claim deadline and 2 call times, follow-ups day 1/3/6, call
   confirmation, reminder, session prep, sneak peek, gallery + booking window). Give them
   to Oscar **in chat or in the Drive doc**, not in the repo.
5. **Pre-launch checklist** (give as a list Oscar can tick):
   - [ ] Config reviewed by Oscar (spelling, accents, dates, prize).
   - [ ] Landing live on preview; form stores the lead and opens WhatsApp (iPhone + Android).
   - [ ] Tracking (Meta only, no personal data): `ViewContent` on the landing, `Lead` (browser +
     server, deduplicated) on a test entry in Events Manager → Test events (see `docs/marketing/tracking-plan.md`). Delete the test lead.
   - [ ] WhatsApp Business: greeting updated, quick replies for this campaign, labels ready.
   - [ ] Calendar booking page open for the call window.
   - [ ] Ad set: URL = the landing, UTM `utm_source=meta&utm_campaign=<slug>`, budget set,
     no other paid campaign running.
   - [ ] Ad spend for this campaign will be entered in `/admin` when it closes.
   - [ ] `active: true` set on launch day; end date set.

## Output
1. The campaign JSON (code block or file path).
2. Ad variants table: angle · primary text · headline · description · counts · hypothesis.
3. WhatsApp sequence (chat or Drive only).
4. The checklist.
5. Open questions / `[NEED: …]` items.
