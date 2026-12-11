# ADR 0011 — Leads as anonymous metrics; Meta Pixel + Cloudflare Web Analytics only

- **Status:** Accepted (Oscar, 2026-12-10).

## Context
The lead form opens WhatsApp with the couple's message, and the whole conversation happens there.
The phone field was removed (2026-12-10), so a stored lead can't be contacted from `/admin` anyway.
Storing names, venues and love stories in our DB adds privacy risk and notice obligations for little
benefit. Oscar uses Meta Ads Manager but does not use Google Analytics.

## Decision
**Leads = metrics only.**
- The DB stores **no personal data from the form**: no names, venue, story or free text.
- What is stored per entry: campaign/source, locale, timestamp, the answers to **multiple-choice**
  fields (e.g. "has a photographer", budget range) and a **short lead code** (e.g. `K7M2`).
- The code is added to the pre-filled WhatsApp message (e.g. "Código: #K7M2"). Oscar updates the
  funnel status for that code in `/admin` (replied → video call → free session → booked, lost reason).
  Resultados reports the funnel per campaign from these rows.
- The form text still goes to WhatsApp unchanged. That is the only place it exists.

**Analytics.**
- **Meta Pixel + Conversions API: kept.** CAPI sends no name or phone; it matches on fbp/fbc,
  IP and user agent, with the browser `eventID` for deduplication.
- **Google Analytics (GA4): removed** from `apps/photo`.
- **Cloudflare Web Analytics: added.** It's cookieless, free, and collects no personal data.

**Bookings back to Meta (option a, Oscar 2026-12-10).** Each lead row keeps Meta's own `fbp`/`fbc`
cookie IDs (pseudonymous), never IP or user agent in clear. When Oscar marks a code as booked in
`/admin`, the server sends a CAPI `Schedule`/`Purchase` event with those IDs, so Meta learns which ads
lead to bookings. That status tap is the only bridge, since the booking happens in WhatsApp.
The earlier signal is `Schedule` when the **video call** is booked (not the free session), because it
happens more often and gives Meta more examples. `Purchase` is sent when the wedding is booked (Oscar, 2026-12-11).

**Form (2026-12-10).** Multiple-choice only beyond the core fields. The highlight-film interest question
is removed (it's a pilot). After "¿Ya tienen fotógrafo?" the form asks "¿Les gustaría que fuera su
fotógrafo?" with the options *Sí, nos encantaría* / *Nos gustaría conocer más* / *Por ahora solo la sesión*. Two more one-tap questions (Oscar,
2026-12-10): "¿Qué tipo de boda planean?" (Civil · Religiosa · Civil y religiosa · Aún no sabemos) and
"¿Cuándo les acomoda más la videollamada?" (Entre semana en la tarde · Entre semana en la noche · Fin de semana).

**Privacy notice:** short, sole-trader version. It keeps the WhatsApp mention, contact is via WhatsApp,
and the responsible party is Oscar Ernesto Sanchez Olguin (no accents, as he asked).

## Consequences
- + Much less personal data stored; simpler privacy notice; same campaign metrics.
- + One ad tool to set up (Meta), plus zero-config Cloudflare stats.
- − Entries can't be read in `/admin`, only in WhatsApp. Unsent forms are anonymous counts.
- − Slightly weaker Meta matching (no hashed name/phone). Accepted.
- − Lead statuses depend on Oscar entering the code's progress in `/admin`.
