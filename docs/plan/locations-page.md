# Locations page (`/locaciones`): plan

Status: **built (phase 1)** 2026-12-07 from Oscar's list (23 places). Open: photo per place, zone/best time/parking per place, phase 2 (DB + admin editor). Proposed by Oscar, shaped with session 4
(`docs/marketing/giveaway-improvement-plan.md` §7 on `claude/04-marketing`).

## What it's for

1. **Before the video call:** Oscar sends one link instead of a long pasted list, and the couple
   tells him which places they like (giveaway template A2/A3).
2. **Search:** "lugares para sesión de fotos en Ciudad Juárez", "dónde tomar fotos en Juárez".
3. **Sharing:** useful enough to post in Facebook groups without looking like an ad.

What makes it better than a list: **a real photo of Oscar's taken at each place**. Competitors can't copy that.

## How it looks (phone first)

```
[Header: Oscar Olg · Menú · English]

H1  Lugares para sesión de fotos en Ciudad Juárez
    Los lugares donde más me gusta fotografiar, con fotos reales de mis sesiones.
    Marquen sus favoritos y mándenmelos por WhatsApp.

[Naturaleza] [Arquitectura y ciudad] [Cafés y restaurantes] [Quintas] [Fuera de la ciudad]
   ↑ chips: tap = jump to that section (all places stay on one page, good for Google)

── Naturaleza ───────────────────────────────
┌───────────────────────────┐
│ (Oscar's photo at the place, 4:5)  ♡     │  ← tap ♡ to mark as favourite
│ Parque X                                │
│ Zona: Pronaf                            │
│ ☀ Mejor hora: atardecer  · Gratis · 🅿 │
│ "Ideal para fotos naturales entre…"     │  ← 1–2 lines
│ Cómo llegar ↗ (Google Maps)             │
└───────────────────────────┘
(2 columns on tablet, 3 on desktop)

── Arquitectura y ciudad ─── … same cards …
── Quintas y espacios exclusivos ─── "Con costo o permiso" badge
── Fuera de la ciudad ─── Samalayuca as the closer ("Sesiones épicas")

[Testimonial]
[CTA: the active campaign (e.g. "Ganen una sesión de compromiso") or, if none, "Agenda tu sesión" → /contacto]

┌ sticky bar, only after marking ≥1 favourite ───────┐
│ 3 favoritas   [Enviar mis favoritas por WhatsApp] │
└────────────────────────────────────────┘
```

## How it behaves

- **Favourites:** tap ♡ on any card. A bar appears at the bottom: "Enviar mis favoritas por WhatsApp".
  It opens WhatsApp with "Hola Oscar, estas son las locaciones que nos gustan: Parque X, Café Y…".
  Not a lead form: these couples are already chatting with Oscar. The choice is kept in the URL
  (`?favoritas=parque-x,cafe-y`), so a reload or a shared link keeps it. No account, no cookies.
- **Category chips** jump to sections instead of hiding cards, so everything stays visible and indexable.
- **"Cómo llegar"** opens Google Maps (app on phones). No embedded map: maps are heavy, slow down
  phones and can cost money. A single map with all the pins could come later if it's worth it.
- **Cost/permit:** only a flag ("Gratis" / "Con costo o permiso"), never amounts (they change and
  would go stale). Oscar verifies each flag.
- **Places without one of Oscar's photos** show as a compact text card (decision for Oscar, below).
- Photos lazy-load; the first two load right away. Same Cloudinary loader as the rest of the site.

## Data (one entry per place)

| Field | Example | Notes |
|---|---|---|
| name | Parque X | |
| slug | parque-x | for favourites/URLs |
| category | naturaleza | one of the 5 |
| area | Pronaf | colonia/zone, helps people picture it |
| mapsUrl | Google Maps link | |
| bestTime | atardecer | mañana / mediodía / atardecer / cualquier hora |
| cost | free / paid_or_permit | flag only |
| parking | yes / no / unknown | |
| note es / en | "Ideal para…" | 1–2 lines |
| photo | Cloudinary photo | optional |
| position | 1, 2, 3… | order within its category |

- **Phase 1:** a JSON file in the repo (`src/content/locations.json`), filled from Oscar's list, same
  pattern as campaigns and collections. Adding a place is a small data edit, not code.
- **Phase 2:** a `locations` table + admin editor (session 3), so Oscar adds places from the iPad. The
  page doesn't change; only where the data comes from.

## SEO

- Title: "Lugares para sesión de fotos en Ciudad Juárez | Oscar Olg". Indexable once the site launches.
- Real intro text + one short note per place (not just names). Structured data: `ItemList` of `Place`.
- Share preview (OG image): one of the location photos. hreflang with the English page.
- English: `/en/photo-locations` with the same places. The note falls back to Spanish where there's no
  English note yet.

## What Oscar needs to send

1. The list of places (about 24). For each one: name, category, Google Maps link, zone, best time of
   day, free or paid/permit, parking, and a one-line note. The current WhatsApp list is a fine start;
   the rest can be filled in gradually.
2. Which of his photos was taken at each place (or "none yet").

## Decisions for Oscar

1. Show places without a photo of his as text-only cards, or hide them until he has one?
2. Favourites → WhatsApp: yes?
3. English page now (same places, English labels) or later?
