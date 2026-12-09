# Session 4 — Marketing, tracking & SEO

**Start with:** "Read `docs/plan/README.md` and `docs/plan/sessions/04-marketing.md`. Here are my last 90 days of Meta Ads data: …"

## Goal
Know exactly which ads and channels produce **booked weddings**, and open a paid portrait
channel. Mostly strategy and content; code parts are coordinated with sessions 2–3.

## Reality check
The ad budget is very small (real figures in the private Drive doc "Números del negocio").
Don't design a big-budget ads system. Priority order:
1. **The giveaway funnel is the proven channel** (most bookings come from it). Measure it:
   ad spend → entries → free sessions → bookings; improve the ad, page and follow-up.
   Then design new dynamics with the same mechanics (portrait minis, XV, San Valentín).
2. Local SEO + Google Business Profile + reviews (Track D) — free, compounding.
3. Referral routine: past couples, planners, venues.
4. Instagram/Reels content plan.
5. Small, focused Meta campaigns (click-to-WhatsApp) with a clear test per month.

## Giveaway baseline
Steps: entries → offered a session ("winners", almost all) → reply to the congratulations and book
the video call → free session → wedding booked. Oscar's per-campaign counts are in the private Drive
doc "Números del negocio". The biggest drop is at the congratulations reply.

Ideas to test:
- **Biggest leak = the congratulations reply.** Reply within minutes, send a voice note,
  give a claim deadline (e.g. 48 h), include a booking link for the video call, follow up on day 1 and 3.
- Ads already use "5 winning couples…" framing — good. Check the page and the rules text say
  the same, so it reads as a limited offer rather than a random draw (confirm in session 6).
- Cadence: one campaign about every 2 months (~6/year). Plan dynamics on a yearly calendar.
- **Start the session by asking Oscar for his current leads → conversion method** and turn it
  into a written, repeatable process (WhatsApp templates + statuses).
- Track each step in `/admin` leads (session 3) instead of memory.

## Inputs Oscar provides
- Meta Ads Manager export (CSV) — last 90 days: campaign, ad set, ad, spend, results, cost per result.
- Rough funnel: WhatsApp conversations/month → quotes sent → bookings.
- Screenshots of the Instagram grid and top posts (Instagram can't be read by Claude directly).
- Current prices (final) for weddings and any portrait offer.

## Track A — Wedding funnel (now)
- Analyze ad data; recommend campaign structure, audiences, creative angles (bride/groom personas).
- Weekly WhatsApp routine: label each chat (new/quoted/booked/lost) → monthly cost per booking.
- Ad copy & Reels hooks in Spanish (brand voice), plus English variants for El Paso.

## Track B — Portraits (now)
- Diagnose why portrait ads didn't convert; design 2–3 fixed-price offers
  (XV años, graduaciones May–June, parejas/San Valentín, familia/Navidad).
- Offer pages (built in session 2) + separate Meta campaign + seasonal calendar.
- Turn collaborations into portfolio content and referrals.

## Track C — Tracking (with sessions 2–3)
- See [explainers/ad-tracking-capi.md](../explainers/ad-tracking-capi.md).
- Define the event plan: `ViewContent`, `Lead`, `Contact` (WhatsApp click), later `Schedule`/`Purchase` when booked.
- Implement Pixel + Conversions API with deduplication; verify in Meta Events Manager.

## Track D — Local SEO (start now, it's free)
- See [explainers/local-seo.md](../explainers/local-seo.md).
- Google Business Profile setup/optimization, review-collection routine, directory listings,
  keyword plan (es + en), one "real wedding" story per month.

## Possible tools
- Meta Ads / Search Console MCP servers exist only as community projects — evaluate security
  before connecting an ad account; CSV exports are enough to start.
- A monthly scheduled Claude session can produce a report from the exports you drop in the repo
  (private folder) or share in chat.

## Carried over from the old `marketing-analytics` agent (removed in session 1)
Events the live site actually sends today (`legacy/src/lib/analytics.ts`), used by the giveaway funnel.
Start from these, not from the old 40+ event plan:
`trackCampaignLandingView`, `trackLeadFormView`, `trackLeadFormStarted`, `trackLeadFormFieldFilled`,
`trackLeadFormCompleted`, `trackLeadFormSubmitted`, `trackLeadFormWhatsAppOpened`, `trackLeadFormError`,
`trackCTAClick`, `trackCampaignSignup`. UTM parameters (`utm_source/medium/campaign/content/term`) are captured.
Persona and tone notes now live in `docs/brand/guidelines.md`.

## Review the old campaign docs (with Oscar)
The old giveaway playbook and the WhatsApp/call templates are in Google Drive
(`Recursos para negocio / Estrategia y docs del sitio (antes en GitHub)`, files starting with `ARCHIVO –`).
They were written in April 2026 for a much bigger ad budget than the real one, so their projections are unrealistic.
Keep what matches what Oscar really does (free session as the sales meeting, fast WhatsApp reply)
and write a current one-page playbook in the same Drive folder.
