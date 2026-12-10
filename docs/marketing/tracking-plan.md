# Tracking plan: Meta Pixel + Conversions API + GA4 (new site)

Owner of the plan: session 4 (marketing). **Implementation: session 2** (Oscar's decision,
2026-12-07), with CAPI inside session 3's `submitLead` `after()`. Verification: session 4 + Oscar.
Background: [explainers/ad-tracking-capi.md](../plan/explainers/ad-tracking-capi.md).

## Rules
1. **No personal data in the browser events** (no names, phone, email in Pixel or GA parameters).
   This fixes audit item H7.
2. Personal data goes to Meta **only from the server (CAPI), hashed (SHA-256)**, and only what the
   lead form collected.
3. Every event that is sent from both browser and server shares one **`event_id`**, so Meta deduplicates it.
4. Scripts load only in production (not on previews unless a `?debug_tracking=1` / env flag is set for
   verification), and never on `/admin`. (`/guia` was dropped.) Preview opt-in: `TRACKING_PREVIEW=on` or `?debug_tracking=1`.

## Config (Vercel env, production + preview)
| Variable | Public? | Source |
|---|---|---|
| `NEXT_PUBLIC_FB_PIXEL_ID` | yes | same name as the old site; Oscar's Pixel ID from Events Manager |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | yes | same name as the old site; `G-…` from GA4 |
| `META_CAPI_ACCESS_TOKEN` | **secret** | Events Manager → Settings → Conversions API → Generate token. Oscar pastes it into Vercel himself; never in the repo or chat. |
| `META_TEST_EVENT_CODE` | no (server only) | Events Manager → Test events; set only on preview during verification, then remove |

## Events

| Event (Meta) | GA4 | Where | Browser | Server (CAPI) | Parameters (no PII) |
|---|---|---|---|---|---|
| `PageView` | `page_view` (automatic) | every page | ✅ | — | — |
| `ViewContent` | `view_item` | `/landing/[slug]` load, `/bodas` | ✅ | — | `content_name`: campaign slug or page |
| `Lead` | `generate_lead` | giveaway form **successfully stored** (after the server action returns ok, before opening WhatsApp) | ✅ with `event_id` | ✅ same `event_id`, in `after()` | `content_name`: campaign slug; `content_category`: campaign type |
| `Contact` | `contact` | any "Consultar disponibilidad" / WhatsApp tap (`trackContact(page)` already exists) | ✅ | optional later | `content_name`: page key (home-hero, bodas-coleccion-<slug>…) |
| `Schedule` (later) | — | Oscar marks a lead "Llamada agendada" in `/admin` | — | ✅ | `content_name`: campaign slug |
| `Purchase` (later) | — | Oscar marks a lead "Apartado" in `/admin` | — | ✅ | `value`: package price, `currency`: MXN |

`Schedule` / `Purchase` come after launch, once `/admin` statuses exist (they tell Meta which ads
produce **bookings**, not just entries). Not blocking for launch.

### CAPI payload for `Lead` (server, inside `after()`)
- `event_name: "Lead"`, `event_time`, `event_id` (generated client-side, sent with the form),
  `action_source: "website"`, `event_source_url` (landing URL).
- `user_data` (the forms no longer ask for a phone, Oscar 2026-12-10, so no `ph`):
  `fn`/`ln` = SHA-256 of lowercase trimmed first/last name, if collected; `client_ip_address` and
  `client_user_agent` from the request; `fbp` / `fbc` from the `_fbp` / `_fbc` cookies (and build `fbc`
  from `fbclid` in the URL if the cookie is missing).
- `custom_data`: `content_name` (campaign slug), `content_category` (campaign type).
- Failures are logged and never block the lead from being stored or WhatsApp from opening.

### Consent
Mention the Pixel/Analytics cookies in the privacy notice (session 6, `/aviso-de-privacidad`).

## Verification on the Vercel preview (before the domain switch)
Done by session 4 with Oscar (he has the Events Manager access):
1. Set `META_TEST_EVENT_CODE` on preview; open Events Manager → Test events.
2. Visit home → `PageView` (browser). Open `/landing/engagement-giveaway` → `PageView` + `ViewContent`.
3. Submit a test entry → `Lead` arrives **twice (Browser + Server) and shows as deduplicated**;
   check event match quality and that no plain-text name/phone appears in parameters.
4. Tap "Consultar disponibilidad" on home and on a `/bodas` collection → `Contact` with the right
   `content_name`.
5. GA4 → Realtime/DebugView: `page_view`, `generate_lead`, `contact`.
6. Delete the test lead in `/admin`; remove `META_TEST_EVENT_CODE`.
7. After launch: in Ads Manager, the giveaway campaign's result = Leads (website); compare count with
   `/admin` leads after the first week.

## What Oscar needs to do
- Copy the **Pixel ID** and the **GA4 Measurement ID** (both public) into the host's settings
  (Cloudflare, ADR 0007), or send them to session 2.
- Generate the **CAPI access token** and paste it into the host's secrets himself as `META_CAPI_ACCESS_TOKEN`.
- Be available ~20 minutes for the preview verification.
