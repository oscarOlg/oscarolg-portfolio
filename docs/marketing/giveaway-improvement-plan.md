# Giveaway funnel: improvement plan

Based on Oscar's current method (2026-12-04). The process itself is in
[giveaway-process.md](./giveaway-process.md).

## Where couples are lost today

```
Entry → auto-greeting → winner → congratulations ──(no reply: nothing sent)──✗  ← biggest leak (30–50 %)
      → call set by hand → reminder by hand → Meet link by hand → session
      → photos → "decide after the photos" ──(no deadline, no follow-up plan)──✗  ← second leak
      → deposit → contract
Tracking: Excel that's hard to keep updated → no numbers per step.
```

## Priorities (do them in this order)

### 1. Follow up when they don't reply (free, this week)
**Problem:** nothing is sent after the congratulations message. People miss messages, get busy, or
weren't sure it was real.
**Change:** voice note + congratulations with a **72 h claim deadline** and **two concrete time
options**, then F1 (day 1), F2 (day 3), F3 (day 6). The deadline is honest: there are only 5
spots per campaign.
**Expected:** reply rate up from ~50 % toward 70–80 %. Measure it next campaign.

### 2. Automate call booking (free, 1 hour)
**Problem:** calendar event, reminder and Meet link are all done by hand.
**Change:** a **Google Calendar appointment schedule** ("Videollamada sesión gratis", 20 min, only the
hours you choose, buffer between calls). Couples pick a slot; the event and the Google Meet link are
created automatically, and they get a confirmation email. Put the link in A1.
Keep offering two times in the text too: some couples prefer to answer in WhatsApp.
*Check in your account:* whether automatic reminder emails are included on your plan. If not, keep the
same-day reminder A4 as a quick reply.

### 3. WhatsApp Business labels + quick replies instead of the Excel (free, 15 min)
8 labels = the 8 statuses; one quick reply per template. Monday routine: go through each label and
send what's due. When `/admin` leads exist (session 3), the statuses move there with the same names.

### 4. Fix the auto-greeting (2 minutes)
It asks giveaway couples what kind of session they want and their date, which they just wrote in the form.
Add one line for giveaway entries (template A0).

### 5. A structured call and an honest booking window (no "pushy" mindset needed)
Oscar finds urgency promos hard, and that's a good instinct. Fake urgency hurts trust in a business
built on referrals. Use **real** limits and state them once, as information:
- **Real scarcity:** one photographer, one wedding per day, Saturdays fill first. "Su fecha
  ([fecha]) sigue libre hoy; la aparto en cuanto reciba el anticipo."
- **Booking window (a reward, not a threat):** "Si apartan en los 14 días después de recibir su
  galería, les incluyo **[Álbum para papás / hora extra]**." It costs little, it's a gift for
  deciding, and after 14 days nothing bad happens: the normal price still applies.
  `[NEED: Oscar picks the gift]`
- **Ask permission on the call** ("¿les mando la guía después de la sesión?"), so the follow-ups
  C1–C3 are expected, not intrusive.
- **Sneak peek ≤ 48 h**, then the gallery + guide together. Excitement is highest right after the session.

### 6. Measure every campaign (start with the next one)
One row per campaign, filled on the Monday after it closes and again 30 days later:

| Campaign | Spend | Entries | Winners | Replied | Calls | Sessions | Booked | Cost/entry | Cost/booking |
|---|---|---|---|---|---|---|---|---|---|

Targets for the next campaign: replied ≥ 70 % of winners · sessions ≥ 80 % of calls · booked ≥ 30 %
of sessions within 30 days of the gallery.
Perdido reasons (see the process doc) show which step to fix next.

### 7. Locations page (`/locaciones`): yes, as a second-phase page
Oscar's idea is good on three counts:
- **SEO:** people search for "lugares para sesión de fotos en Ciudad Juárez", "dónde tomar fotos
  en Juárez" and similar phrases. A local guide is the kind of page that ranks and gets linked.
- **Sharing:** it can be posted in Facebook groups (brides, Juárez, photographers' clients) without
  feeling like an ad, and people save and share useful lists.
- **Ops:** replaces the long pasted list (A3) with one link, for weddings, portraits and XV.

What makes it work (otherwise it's a thin list that won't rank):
- **One real photo of Oscar's per location** (and a link to the session done there). This is the
  differentiator a competitor can't copy.
- Per place: style (natural / urbano / café / quinta), best time of day, **whether there's a cost or
  permit** (💲 today, verify each one), parking, pin.
- Sections in the same order as today's list; "Sesiones épicas" (Samalayuca) as the closer.
- CTA at the bottom: active campaign (giveaway) or "Agenda tu sesión", not a generic contact link.
- Spanish first; English version later for El Paso couples ("photo locations in Ciudad Juárez").
- Content lives in the repo or admin as data (name, category, pin, photo, notes), so adding a place
  is an edit, not code.

→ Sent to session 2 as a proposal; Oscar decides when it goes into the build order.

## What I need from Oscar
- ~~Deposit~~: 20 % on all packages. Still needed: where contracts are signed.
- Oscar used to offer 10 % off for booking early; decide between that and a gift (see §5).
- The booking-window gift (album for parents, extra hour, or something else).
- Numbers from the last 1–2 campaigns if you remember them (sessions done → weddings booked).
- A photo of your own at each location you already have one for (for `/locaciones`).
