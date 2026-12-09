# UX review of the live site + proposal for `apps/photo` (Dec 2026)

Session 2, step 1. Reviewed www.oscarolgphoto.com on 2026-12-03 with Playwright (iPhone 13 at
390×844, and desktop at 1440×900), the `web-design-guidelines` rules and the legacy source code.
Screenshots aren't committed. Re-run the crawl from a session if you need them.

> Status: Oscar answered the open questions on 2026-12-03 (see "Decisions" at the end). The package
> format is still to be checked with session 4.

## TL;DR

The copy and positioning are good ("Vivan su boda sin estrés"), every image has alt text, and the
home page shows a clear CTA on the first mobile screen. The biggest problems are on the pages
that make money:

1. **The giveaway form is ~5 phone screens down the page** (starts at ~3,500 px of 7,000 px), with
   no button at the top to jump to it. Ads land people on a hero with no action.
2. **Giveaway entries aren't stored.** They only exist if WhatsApp opens and the couple presses send.
3. **No portrait offer anywhere.** `/portfolio/portraits` silently redirects to the wedding portfolio.
4. **Photos aren't first.** The home hero is a darkened black-and-white carousel. The portfolio is one
   28,000 px scroll of 73 photos with no weddings, names or venues.
5. **English and SEO basics are missing**: `/en` is a 404, no hreflang, no `robots.txt`, no `sitemap.xml`.

## What works (keep it)

- Headline and promise: *"Vivan su boda sin estrés, recuérdenla con estilo."* Clear who/where/what.
- Home: primary CTA visible on the first mobile screen. No horizontal scroll on any page. No layout shift.
- All images have meaningful `alt`. `<html lang="es">`. JSON-LD (`ProfessionalService`) present.
- Contact form asks *"¿Qué es lo más importante para ustedes en sus fotos?"* instead of budget (on brand).
- The giveaway page explains the steps ("Cómo participar") and what happens after sending.
- The real testimonial with the couple's photo ("Nuestras fotos parecen sacadas de una película").

## Findings, by priority

### High — costing bookings now

| # | Page | Problem | Fix in the rebuild |
|---|---|---|---|
| H1 | Giveaway | Form starts ~5 screens down; hero has no button. Ad visitors must scroll past bio, gallery, rules. | Hero CTA "Quiero participar" → scrolls to the form. Put the form right after a short offer + 3 photos. Sticky bottom bar on mobile until the form is in view. |
| H2 | Giveaway | Entries are not stored; `window.open()` after submit can be blocked by iOS/in-app browsers (Instagram/Facebook webviews). | Server Action stores the entry first, then opens WhatsApp in the same tab. Show a "Abrir WhatsApp" button as a fallback. ([ADR 0008](../adr/0008-photo-site-contracts.md)) |
| H3 | Giveaway | 7 fields, 6 required, including **budget** (against brand rules) and "¿me considerarían como su fotógrafo?". Long form = fewer entries. | Ask only what's needed to pick winners and start the chat: names, wedding date (month/year is fine), city/venue, their story, "¿ya tienen fotógrafo?". Budget: decide with session 4 (as a campaign setting, not code). |
| H4 | Forms | Inputs use 14 px text → iOS Safari zooms in when you tap a field. Placeholders are very light grey (`gray-300`, fails contrast). Labels are 12 px uppercase grey. No `autocomplete`/`name`. | 16 px inputs, real labels in sentence case, `autocomplete` (name, tel), visible borders, inline errors. |
| H5 | Portraits | No portrait page or prices. `/portfolio/portraits` and `/portfolio/weddings` both redirect to `/portfolio`. | `/retratos` with fixed-price session cards (XV, graduación, pareja, familia) and a book button. |
| H6 | Portfolio | One 28,000 px page, 73 photos (2.2 MB), no `h1`, no grouping, no couple/venue names. | `/historias`: a grid of real weddings (cover, couple, venue, city). One page per wedding with 20–40 photos and a short story. Venue names help local SEO. |
| H7 | Tracking | On submit, the couple's **name is sent to Google Analytics** in an `email` parameter (`trackLeadFormSubmitted`). Google's terms forbid personal data in GA. | Send no personal data to GA/Pixel from the browser. Names go to the DB; Meta gets hashed data via CAPI (session 4). Worth a small fix in `legacy/` now. |

### Medium

| # | Page | Problem | Fix |
|---|---|---|---|
| M1 | Home | Hero is a desaturated, darkened carousel (5 autoplay slides). The real LCP image is a 431 KB JPEG. Mobile LCP measured at 3.6 s on a fast connection. | One full-colour hero photo, preloaded, AVIF/WebP from Cloudinary. No autoplay carousel. |
| M2 | All | Brand fonts (Playfair Display + Lato) don't load. The site renders in the default system font. | Load fonts with `next/font` (self-hosted, no layout shift). Revisit the pairing in the design tokens. |
| M3 | Home | "Fechas de fin de semana limitadas para 2026" is stale (it's December 2026). | Year-agnostic copy, or a value from config. |
| M4 | All | Only one testimonial on the whole site, and none next to the giveaway form. | Testimonials in the DB. One next to every main CTA. |
| M5 | Home → Contact | "Consultar disponibilidad" goes to a 7-field form, then WhatsApp. Two steps. | Short form (5 fields) on `/contacto`, plus a direct "Hablemos por WhatsApp" link for people who prefer it. |
| M6 | Giveaway | Shows the full price of a wedding collection and ends with "¿Dudas?" → links to portfolio/contact, which send people away from the form. | Keep the funnel closed: no outbound links below the form except WhatsApp. Price talk happens in the free session/guide. |
| M7 | Services | 13,000 px on mobile, long paragraphs, 28 text blocks under 14 px. | `/bodas`: 3 collections as short cards with "desde $X", the full detail in the private `/guia`. |
| M8 | SEO | `/en` is a 404 (English is a client-side toggle, invisible to Google). No hreflang, no `robots.txt`, no `sitemap.xml`. Duplicate brand in a title ("… \| Oscar OLG Photography \| Oscar Olg Photography"). | next-intl routes, hreflang, `sitemap.ts`, `robots.ts`, one title template. |
| M9 | All | Floating WhatsApp bubble covers content (on the giveaway it sits over photos and next to form fields). | On mobile, a slim bottom CTA bar that hides when a form is on screen. |

### Low

- Tap targets under 44 px: menu button (38×30), carousel dots (12×6), footer links (20 px high), social icons (24×24).
- Console errors on every page: an SVG `<line>` with `undefined` coordinates (an icon component).
- About page: one photo, a long block of text; the `h1` is an SEO string ("Oscar Olg Photography — Fotógrafo de Bodas…") rather than a human line.
- Contact hero: light-blue text on a grey photo is hard to read.
- `/studio` (Sanity Studio) is public. It needs a login, but it ships 6 MB. It goes away with Sanity.
- The word "Giveaway" in a Spanish headline. Consider "Sorteo" or "Sesión de compromiso de regalo" (session 4 to test).

## Patterns that work on wedding & portrait photographer sites

General patterns, not copied from any one site:

- **The first screen is a photo, not a design.** One strong colour image, short promise, one button.
- **Proof next to every ask.** A testimonial with the couple's photo beside each CTA, plus "X bodas en Juárez y El Paso"-style local proof.
- **Real weddings as stories.** Couple + venue + city, a short narrative and 20–40 photos. Couples search for their venue; Google rewards it.
- **"Desde $X" on the public page, full guide in private.** A starting price filters out bad fits and builds trust; the detailed guide is sent after the first chat.
- **Short inquiry form, date first.** Date and venue are the qualifying fields. 4–6 fields max.
- **Process in 3–4 steps** ("Escríbanme → videollamada → sesión de compromiso → su boda"). Reassures the "no surprises" partner.
- **Portraits sold like products.** Fixed price, what's included, how long, how many photos, a book button. Seasonal mini-sessions as campaigns.
- **Campaign landing pages with a deadline and limited spots**, a single action, no main navigation.

## Proposed sitemap

Spanish is the main language. **Recommendation:** Spanish at the root with no prefix and English under
`/en` (next-intl `localePrefix: "as-needed"`). That way `/landing/engagement-giveaway` stays exactly
the same URL with no redirect for ad traffic. (Needs Oscar's OK, since the plan said `/es/...`.)

```
/                         Inicio                          /en                     Home
/bodas                    Bodas                           /en/weddings
/retratos                 Retratos (LATER, see Decisions) /en/portraits
/portafolio               Curated grid of best photos     /en/portfolio
/sobre-mi                 Sobre mí                        /en/about
/contacto                 Contacto (short form)           /en/contact
/landing/[slug]           Campaign template (no nav)      /en/landing/[slug]
/guia                     Private investment guide (noindex, link sent by WhatsApp)
/photo-booth              RESERVED, not built: pilot only (Oscar, 2026-12-07)
/aviso-de-privacidad      Privacy notice (forms collect personal data; session 6)
/admin                    Private (session 3)
```

### Redirects at launch (301)

| Old URL | New |
|---|---|
| `/landing/engagement-giveaway` | **same URL**, same content system |
| `/services` | `/bodas` |
| `/portfolio`, `/portfolio/weddings` | `/portafolio` |
| `/portfolio/portraits` | `/portafolio` (→ `/retratos` once it exists) |
| `/about` | `/sobre-mi` |
| `/contact` | `/contacto` |
| `/private-investment-guide` | `/bodas` |
| `/studio` | `/` |

## Wireframes (mobile, top to bottom)

Notation: `[Button]`, `(photo)`, `…` = more of the same. Every page: slim header (logo, menu,
ES/EN), footer (contact, socials, legal). Mobile: bottom CTA bar except on landings and forms.

### Inicio `/`
```
(full-colour hero photo, full width)
H1  Vivan su boda sin estrés. Recuérdenla con estilo.
    Fotografía de bodas en Ciudad Juárez y El Paso.
[Consultar disponibilidad]            ← primary (→ /contacto)
 Ver historias →                       ← text link

Testimonial: (couple photo) "Nuestras fotos parecen…" — Analaura & Job

H2  Historias reales
(cover) Couple · Venue     ×3 featured weddings      [Ver todas las historias]

H2  Cómo trabajamos          1 Escríbanme  2 Videollamada  3 Sesión previa  4 Su boda

H2  Retratos                 (photo) XV · graduación · pareja · familia   [Ver sesiones]

(active campaign banner, if any)  "Sesión de compromiso de regalo — hasta el 31 de enero" [Participar]

Closing: Hablemos de su boda   [Consultar disponibilidad]  [WhatsApp]
```

### Bodas `/bodas`
```
(hero photo)  H1 Fotografía de bodas en Ciudad Juárez y El Paso
Promise in 2 lines + [Consultar disponibilidad]
H2 Lo que pueden esperar   3 short points (cero poses rígidas · cobertura documental · proceso claro)
Featured galleries ×3 (from DB)
H2 Colecciones             3 cards: name · 1 line · "desde $X" (prices from DB)
                           [Recibir la guía completa] (→ form or WhatsApp; guide link sent after)
Testimonial
H2 Preguntas frecuentes    accordion (FAQ schema)
[Consultar disponibilidad]
```

### Retratos `/retratos`
```
H1 Sesiones de retrato en Ciudad Juárez
Cards (from DB):  (photo) XV años · duración · # fotos · precio fijo   [Reservar por WhatsApp]
                  Graduación … · Pareja … · Familia …
Mini-sessions: active campaigns of type mini-session
H2 Cómo es una sesión (3 steps) · FAQ (ropa, locación, entrega)
```

### Historias `/historias` and `/historias/[slug]`
```
Grid: (cover) Ana & Luis · Hacienda X · Juárez        (filter: bodas / sesiones, via URL ?tipo=)
Detail: H1 Ana & Luis — Boda en Hacienda X, Ciudad Juárez
        short story (3–5 lines) · photo grid (tap → lightbox) · testimonial if any
        [¿Su boda es en X? Consulten disponibilidad]
```

### Campaign landing `/landing/[slug]` (the template that books weddings)
```
(no main nav; logo only)
(hero photo)  eyebrow: ¿Recién comprometidos?
H1  Sesión de compromiso de regalo        (copy from campaign config)
    2 lines: what they win, for whom, deadline · "Quedan N lugares" (optional)
[Quiero participar]  → scrolls to form

3 photos (from campaign) · 1 testimonial
Cómo participar: 1 Cuéntenme su historia 2 Videollamada breve 3 Su sesión

FORM (fields from campaign config)
  Nombre · Nombre de tu pareja · Fecha de la boda · Lugar · Su historia · ¿Ya tienen fotógrafo?
  [Enviar y abrir WhatsApp]
  → stored → same-tab WhatsApp with the message filled in
  → thank-you state: "¡Listo! Si WhatsApp no se abrió: [Abrir WhatsApp]"
Short bio of Oscar (photo + 3 lines)
Small print: rules, dates, privacy link
```

### Contacto `/contacto`
```
H1 Consulten disponibilidad para su boda
Form: Nombres · Fecha · Lugar · Teléfono (WhatsApp) · ¿Qué es lo más importante para ustedes en sus fotos?
[Enviar y abrir WhatsApp]   ·   or "Prefieren escribir directo? [WhatsApp]"
Testimonial · "Respondo en menos de 24 h"
```

### Sobre mí `/sobre-mi`
```
(portrait of Oscar)  H1 Soy Oscar. Fotografío bodas sin poses rígidas.
Story (engineer → photographer, introvert who observes) in short paragraphs
2–3 behind-the-scenes photos · testimonial · [Hablemos]
```

### Guía `/guia` (noindex)
```
Same content as today's private guide, sourced from DB packages. [Agendar videollamada] [WhatsApp]
```

## Performance & accessibility budget for the rebuild

- Mobile LCP < 2.5 s, CLS < 0.1, Lighthouse ≥ 90 in all four categories (Lighthouse CI in PR checks).
- Hero image preloaded; every other image lazy. All images through the Cloudinary loader (ADR 0008).
- Inputs ≥ 16 px; tap targets ≥ 44×44 px; body text ≥ 16 px; contrast ≥ 4.5:1.
- No client JS on pages without interaction. Client components only for the form, lightbox, menu.
- Respect `prefers-reduced-motion`. No autoplay carousels.

## Decisions (Oscar, 2026-12-03)

1. **URLs:** Spanish at the root (`/bodas`), English under `/en/...` (next-intl `localePrefix: "as-needed"`).
   The giveaway URL stays exactly the same.
2. **Portraits: later.** v1 ships without `/retratos`. Oscar will define the offer with session 4 first.
   Until then `/portfolio/portraits` redirects to the portfolio. Portrait mini-sessions can launch earlier
   as a campaign (`/landing/[slug]`, type `mini-session`), because that needs config, not code.
3. **Packages: 3 collections + "personalícenla".** (Proposed 2026-12-03, to check with session 4.)
   3 ready-made collections ("La más elegida" in the middle) plus a short list of extras (5–6 max:
   extra hour, album, engagement session, prints…). A 4th card says "¿Necesitan algo distinto? La
   armamos a su medida" and opens WhatsApp. No blank-page builder: the presets carry the decision,
   and the extras cover the "build your own" wish. Public `/bodas`: the 3 cards with "desde $X".
   Private `/guia`: full detail, plus a simple picker (choose a collection, tick extras, see the
   total, send by WhatsApp). Prices and extras come from the admin.
4. **Budget field on the giveaway: keep it.** This is a deliberate exception to the "never ask budget"
   rule, for qualifying giveaway entries only. Wording follows the brand vocabulary ("¿Qué inversión
   tienen contemplada para su fotografía de boda?"), and the answer is a select with ranges (set in
   the campaign config) instead of free text.
5. **Portfolio: a curated grid of the best photos (not per-wedding stories).** Oscar has few weddings
   so far, and venue names matter less to couples in Juárez than in the US. `/portafolio` shows the 24–36
   strongest photos (not 73): a mix of getting ready, ceremony, portraits, party and couple sessions,
   with a lightbox. Photos chosen in the admin ("featured on portfolio"). No venue names. Per-wedding
   gallery pages can be added later without a redesign, since photos already belong to galleries in
   the DB (session 3 schema).

## Open questions (original, answered above)

1. OK with Spanish at the root (`/bodas`) and English at `/en/...`? (Keeps the giveaway URL with no redirect.)
2. Portrait sessions: which types and prices do you want to sell first? (Prices go in the admin, not the repo.)
3. Keep "desde $X" for wedding collections on the public `/bodas` page?
4. Budget question on the giveaway form: keep or drop? (Session 4 also has an opinion.)
5. Can you name 3–5 weddings to feature as stories (couple's OK to show names + venue)?

## Later decisions (2026-12-03, Oscar + session 4)

- **Concept-session giveaway** at `/landing/sesion-concepto` (new site only; the ad waits for launch).
  It runs next to `/landing/engagement-giveaway`, which stays as is. Same short form, plus a
  "¿Por dónde va su idea?" choice (with "No sé, ayúdenme a elegir") and an optional concept text.
  The rules line says photos from the chosen sessions may be used in the portfolio and social media.
  Session 4 suggested a consent checkbox; the legal wording comes from session 6.
- **Short option lists (≤ 6) render as tappable buttons**, not dropdowns (one tap on a phone).
- **Budget ranges** (session 4, aligned with the collections): Aún no lo sabemos · Menos de $8,000 ·
  $8,000–$12,000 · $12,000–$18,000 · Más de $18,000.
- **Home "Cómo trabajamos" step 3** is "Sesión previa" with no "(opcional)" (session 4). The
  collection cards will show which collections include it.
- **Packages** (session 4 agrees): 3 collections + up to 5 extras + "¿Necesitan algo distinto?" card
  (civil/intimate weddings go there). "Desde $X" on the public `/bodas`; no prices on giveaways.
  Final prices and the extras list: Oscar, entered in the admin.

## Decisions (Oscar, 2026-12-04)

- **No private investment guide.** Oscar shares the public investment page, so `/bodas` is that page.
  `/guia` is dropped, and at launch `/private-investment-guide` redirects to `/bodas`. Any "arma su
  propuesta" picker would live on `/bodas`, after the pricing talk with session 4.
- **Deposit:** 20% of the collection total. It's in the `/bodas` FAQ.
- **Portfolio built:** `/portafolio` (`/en/portfolio`), 30 curated photos (slot `portfolio`, editable in
  /admin) with a lightbox. The old `/portfolio` already redirects to `/portafolio` through next-intl pathnames.
- **Phone header:** links go in a "Menú" (`<details>`, no JS). Desktop shows them inline.
- **Locations page** (`/locaciones`) proposed by session 4: waiting for Oscar to fit it into the build order.

## New services (planning session, 2026-12-04)

> **Update 2026-12-07 (Oscar):** the highlight film and the photo booth are **pilots, not public offers**.
> No visible mention on public pages, in the packages table or in navigation, and no `/photo-booth`
> page, until Oscar says so. When it comes, the booth is an **editorial** booth (photographer-directed
> portraits, studio light, clean backdrop, no props), not a party booth. The video-interest question
> on the giveaways stays: it's a demand test, worded as a question ("¿Les interesaría…?"), not an offer.

Offers and prices are still being defined by session 6. How the site absorbs them:

- **Highlight film** (photo + video, 1–3 min): part of the top collection or an extra. No new
  structure needed: it's a feature line on a collection or an extra row in the `packages` table,
  edited in `/admin/paquetes`. If it gets its own sample video, `/bodas` gets a short "Película de
  sus mejores momentos" section with a muted, click-to-play video (no autoplay, poster image).
- **Photo booth** (1–2 h at receptions): as a wedding extra (same as above), and as a standalone
  service (XV años, graduaciones, empresas, posadas), with its own page `/photo-booth`
  (`/en/photo-booth`). Its campaigns use the existing `/landing/[slug]` template (a new campaign
  entry, no new code). Build the page when session 6 has the offer.
- **Giveaway question** "¿Les interesa video de sus mejores momentos?": the giveaway forms are
  config (`fields` in each campaign), so adding it is a data change. A yes/no question with 2 options
  renders as tappable buttons.
- **Client galleries** (session 3, phase 2, to replace Pixieset later): reuse `@oscarolg/ui` tokens and
  the lightbox pattern from `/portafolio` for a private, `noindex` gallery view.

## Contact & CTAs (Oscar + session 4, 2026-12-07)

- **No contact form.** Contact is WhatsApp only. `/contacto` (`/en/contact`) is a simple page with
  the WhatsApp button, next steps and testimonials. Giveaway forms stay as they are.
- **One label everywhere: "Consultar disponibilidad"**, opening WhatsApp with a message per page
  (general, collection, portfolio, location). Messages live in `src/content/whatsapp-messages.json`
  and can be edited without code.
- **Floating CTA** (replaces M9's bubble): phones and tablets get a slim bottom bar that hides over
  the closing CTA, the footer and the locations favourites bar (`data-hide-floating-cta`). Desktop
  gets a round button bottom-right, in the page margin. Giveaway landings keep their own
  "Quiero participar" bar and have no WhatsApp float.
- **Tracking:** each click sends `Contact` with the page name only (`src/lib/analytics.ts`,
  `fbq`/`gtag` if loaded). Session 4 adds the scripts.
- **`/sobre-mi` (`/en/about`):** human H1 ("Hola, soy Oscar."), a short story, "Cómo trabajo",
  a testimonial and the CTA. More photos of Oscar go in `site.json → oscarPhotos`.
- Header: 5 links, inline from `lg`, "Menú" below that.

