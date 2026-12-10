# /admin "Resultados": in-house funnel metrics (spec for session 3)

Requested by Oscar 2026-12-07. Meta only sees ad → entry. Bookings happen in WhatsApp and at the
free session, so the source of truth is the leads table with statuses.

**Leads are anonymous (ADR 0011, 2026-12-10):** no names or phone numbers in the DB. Each entry gets a
**lead code** (e.g. `#K7M2`) that is included in the WhatsApp message, so Oscar finds the lead in
`/admin` by the code he sees in the chat and updates its status there.

## Data needed
- **Lead status** (one per lead code, editable in /admin; same names as the WhatsApp labels):
  `nuevo · felicitado · llamada_agendada · sesion_agendada · sesion_hecha · fotos_entregadas · apartado · perdido`
  - `no_seleccionado` for entries not chosen as winners.
  - Store **status history with timestamps** (needed for "days to book" and the later CAPI Schedule/Purchase events).
- **Lost reason** when status = perdido: `sin_respuesta · ya_tenian_fotografo · presupuesto · fecha_ocupada ·
  boda_lejana · solo_querian_sesion · eligieron_foto_video · otro` (+ free note).
- **Booked package** + value (MXN) when status = apartado (from the packages table).
- **Campaign**: already stored (slug + UTM).
- **Manual leads** (agreed with session 3, 2026-12-07): Oscar can add an anonymous lead (a code, no
  name or phone) in /admin with a `source`:
  `web_whatsapp · instagram · facebook · referido · otro`. Same statuses, history and lost reasons;
  grouped by source on the screen, with no ad spend. WhatsApp tap counts stay in the monthly report.
- **Ad spend per campaign**: one number Oscar types in (from Ads Manager), on the campaign record.

## Screen: one row per campaign (+ a total row), filter by date range
| Campaign | Ad spend | Entries | Winners | Replied (≥ llamada_agendada or replied flag) | Calls | Sessions | Booked | Booked % of entries | Cost per entry | Cost per booking | Booked value | Want video (Sí %) | Top lost reason |

- Each count = leads that **reached** that step or a later one (a funnel, not the current status).
- Optional "replied" flag if felicitado → reply → no call needs to be counted separately.
- Mobile-friendly (Oscar uses it on the phone): a card per campaign is fine.
- Export CSV, plus a read-only endpoint for the admin API so a monthly Claude session can read it.

## Monthly report (later)
A monthly Claude session reads this endpoint + Cloudflare Web Analytics visits + a Meta CSV Oscar drops in, and
writes a 1-page report: what worked, what to fix, the test for next month.
