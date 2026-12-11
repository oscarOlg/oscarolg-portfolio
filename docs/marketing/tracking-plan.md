# Tracking plan: Meta Pixel + Conversions API (new site)

Owner of the plan: session 4 (marketing). Implementation: session 2, with CAPI inside session 3's
`submitLead` `after()`. Verification: session 4 + Oscar.
Decisions: ADR 0011 (2026-12-10): **no Google Analytics**, no personal data to Meta, anonymous leads
with a lead code. Visit stats come from **Cloudflare Web Analytics** (cookieless, no setup in this plan).
Background: [explainers/ad-tracking-capi.md](../plan/explainers/ad-tracking-capi.md).

## Rules
1. **No personal data to Meta**, from the browser or the server: no name, phone or email, hashed or not.
2. Matching uses only `fbp` / `fbc` (Meta cookies / `fbclid`), IP address, user agent and the
   `event_id`.
3. Every event sent from both browser and server shares one **`event_id`**, so Meta deduplicates it.
4. Scripts load only in production (previews only with `TRACKING_PREVIEW=on` or `?debug_tracking=1`),
   never on `/admin`.

## Config (host env: Cloudflare, ADR 0007)
| Variable | Public? | Source |
|---|---|---|
| `NEXT_PUBLIC_FB_PIXEL_ID` | yes | Oscar's Pixel ID from Events Manager |
| `META_CAPI_ACCESS_TOKEN` | **secret** | Events Manager → Settings → Conversions API → Generate token. Oscar pastes it into the host's secrets himself; never in the repo or chat. |
| `META_TEST_EVENT_CODE` | no (server only) | Events Manager → Test events; set only on a preview during verification, then remove |

## Events

| Event (Meta) | Where | Browser | Server (CAPI) | Parameters (no personal data) |
|---|---|---|---|---|
| `PageView` | every page | ✅ | — | — |
| `ViewContent` | `/landing/[slug]` load, `/bodas` | ✅ | — | `content_name`: campaign slug or page |
| `Lead` | giveaway form **successfully stored** (after the server action returns ok, before opening WhatsApp) | ✅ with `event_id` | ✅ same `event_id`, in `after()` | `content_name`: campaign slug; `content_category`: campaign type |
| `Contact` | any "Consultar disponibilidad" / WhatsApp tap (`trackContact(page)`) | ✅ | optional later | `content_name`: page key (home-hero, bodas-coleccion-<slug>…) |
| `Schedule` (later) | Oscar marks a lead code "Llamada agendada" in `/admin` | — | ✅ | `content_name`: campaign slug |
| `Purchase` (later) | Oscar marks a lead code "Apartado" in `/admin` | — | ✅ | `value`: package price, `currency`: MXN |

`Schedule` / `Purchase` come after launch, once `/admin` statuses exist (they tell Meta which ads
produce **bookings**, not just entries). **Decision (Oscar, 2026-12-10, option a):** store only the
lead's `fbp` / `fbc` with the lead code at entry time. **No IP or user agent is stored.** When Oscar
marks a code as booked, the server sends `Purchase` with that `fbp`/`fbc`. Not blocking for launch.

### CAPI payload for `Lead` (server, inside `after()`)
- `event_name: "Lead"`, `event_time`, `event_id` (generated client-side, sent with the form),
  `action_source: "website"`, `event_source_url` (landing URL).
- `user_data`: `client_ip_address`, `client_user_agent`, `fbp` / `fbc` (from the `_fbp` / `_fbc`
  cookies; build `fbc` from `fbclid` in the URL if the cookie is missing). **No `fn`, `ln`, `ph`, `em`.**
- `custom_data`: `content_name` (campaign slug), `content_category` (campaign type).
- Failures are logged and never block the lead from being stored or WhatsApp from opening.

### Consent
Mention the Meta Pixel cookie in the privacy notice (session 6, `/aviso-de-privacidad`).

## Verification on a preview (before the domain switch)
Done by session 4 with Oscar (he has the Events Manager access):
1. Set `META_TEST_EVENT_CODE` on the preview; open Events Manager → Test events.
2. Visit home → `PageView`. Open `/landing/engagement-giveaway` → `PageView` + `ViewContent`.
3. Submit a test entry → `Lead` arrives **twice (Browser + Server) and shows as deduplicated**;
   check that no name or phone appears anywhere in the event.
4. Tap "Consultar disponibilidad" on home and on a `/bodas` collection → `Contact` with the right
   `content_name`.
5. Delete the test lead in `/admin`; remove `META_TEST_EVENT_CODE`.
6. After launch: in Ads Manager, the giveaway campaign's result = Leads (website); compare the count
   with `/admin` lead codes after the first week. Visits: Cloudflare Web Analytics.

## What Oscar needs to do
- Put the **Pixel ID** (public) into the host's settings, or send it to session 2.
- Generate the **CAPI access token** and paste it into the host's secrets himself as `META_CAPI_ACCESS_TOKEN`.
- Be available ~20 minutes for the preview verification.
