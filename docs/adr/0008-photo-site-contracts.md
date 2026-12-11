# ADR 0008 — Contracts between the photo site and the backend: images and leads

- **Status:** Accepted by sessions 2 and 3 (2026-12-03), with session 3's amendments folded in.

## Context
Session 2 builds the public pages and forms in `apps/photo`. Session 3 builds the database,
`/admin`, the Cloudinary upload and the lead pipeline. Both work at the same time, so we fix the
two places where their code meets before either side writes it:

1. how a photo stored by the admin becomes an `<Image>` on a public page;
2. what a form sends to the server and what it gets back.

Constraints: Cloudinary free plan (25 credits/month, 1,000 transformations = 1 credit, ADR 0002),
Vercel Hobby (ADR 0007), mobile visitors from Instagram/Facebook in-app browsers, and the rule
that every lead is stored before WhatsApp opens.

## Decision

### 1. Images: Cloudinary loader for `next/image`

**Stored per photo (session 3, `photos` table):** `cloudinaryId` (the Cloudinary `public_id`, no
extension, e.g. `galleries/ana-luis/001`), `width`, `height`, `altEs`, `altEn`. Width and height are
the dimensions of the asset **as stored in Cloudinary** (after the 2560 px cap), as the upload
response returns them, not the camera original's.
Campaigns, testimonials and packages reference photos the same way (`cloudinaryId` + size + alt).

**Rendered (session 2):** `next/image` with a custom loader. Vercel's image optimizer is not used.

```ts
// apps/photo/src/lib/cloudinary-loader.ts   (next.config: images.loader = "custom", loaderFile)
export default function cloudinaryLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const q = quality ? `q_${quality}` : "q_auto";
  return `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/f_auto,${q},c_limit,w_${width}/${src}`;
}
```

- `src` is the `cloudinaryId`. Components always pass `width`, `height`, `alt` (by locale) and `sizes`.
- To keep transformations low, `images.deviceSizes = [640, 828, 1200, 1920]` and
  `images.imageSizes = [96, 256, 384]`. Each photo then has at most ~7 derived versions.
- A unit test checks that `quality` is `undefined` when a component doesn't set it. If Next 16 always
  passes 75, the loader treats 75 as "auto" (`q_auto`).
- Hero images use `priority`. Everything else is lazy (default).
- **Upload rules (session 3):** signed direct upload from `/admin`; the upload preset limits the long
  *Amended (session 3, 2026-12-07):* there is no upload preset. The admin shrinks each photo in the
  browser to 2560 px (long edge) and re-encodes it as JPEG, which drops EXIF/GPS, then uploads it
  with a server-signed request (`apps/photo/src/lib/server/cloudinary.ts`). This also keeps files under
  the free plan's 10 MB / 25 MP limits. The folder stays `<type>/<slug>/`.
  edge to 2560 px and strips EXIF location. Folder: `<type>/<slug>/` (e.g. `wedding/ana-luis/`).
- Env: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (public). Upload keys are server-only (session 3).
- Until Cloudinary is set up, session 2 uses a local fixture loader with the same signature.

### 2. Leads: one Server Action for every form

Session 3 owns the action and the zod schema. Session 2 owns the form UI and imports both.

- **Files:** `apps/photo/src/lib/leads/schema.ts` (zod schema and types, importable by client
  components for inline validation) and `apps/photo/src/app/actions/submit-lead.ts` (`"use server"`).
- **Signature:** `submitLead(prev: LeadResult | null, formData: FormData): Promise<LeadResult>`,
  so forms can use `useActionState` and work without JavaScript.

**Input (FormData fields):**

| Field | Required | Notes |
|---|---|---|
| `source` | yes | `"contact"` or a campaign slug (e.g. `"engagement-giveaway"`) |
| `locale` | yes | `"es"` \| `"en"` |
| `name` | yes | |
| `partnerName` | no | |
| `phone` | no* | Free text as typed ("656 123 4567", "(915) 555-…"). The server normalizes it: 10 digits → +52 or +1 by area code, otherwise kept as typed |
| `weddingDate` | no | `YYYY-MM-DD`, or `YYYY-MM` if they only know the month |
| `venue` | no | free text (venue or city) |
| `message` | no | the "story" / "what matters most" text |
| `answers.<fieldId>` | per campaign | campaign-specific fields, defined in the campaign's form config; stored as JSON |
| `eventId` | yes | UUID made in the browser, used to deduplicate Pixel and Conversions API events |
| `utm_source` … `utm_content`, `fbclid` | no | copied from the landing URL into hidden fields |
| `website` | must be empty | honeypot against bots |

\* Core fields are optional in the base schema. A campaign can make any of them required with
`Campaign.required` (see below). The giveaway will probably require `phone` (Oscar's call; it's config).

The server reads `_fbp`/`_fbc` cookies, IP and user agent itself (they are not form fields).

**Output:**

```ts
type LeadResult =
  | { ok: true; leadId: string | null; whatsappUrl: string; eventId: string }
  | { ok: false; fieldErrors: Partial<Record<string, string[]>>; formError?: "rate_limited" | "server" };
```

- `fieldErrors` is keyed by the FormData field name (campaign answers as `answers.<fieldId>`), so the UI
  maps each error straight to its input. Values are **error codes**, not text: the `LeadErrorCode` union
  exported from `schema.ts` (`required`, `invalid`, `invalid_date`, `too_long`, `invalid_phone`). The UI
  translates them per locale.
- **Rate limit:** server-side, counted per hashed IP in the leads table. A hit returns
  `formError: "rate_limited"`; the UI just shows a message.
- **Order on the server:** validate → save lead → build the WhatsApp URL (message template comes
  from the campaign or contact config, per locale) → return. The Conversions API call runs after the
  response with `after()` from `next/server`, so it never delays the couple.
- **The couple never gets stuck:** if the database write fails, the action logs the error and still
  returns `ok: true` with `leadId: null` and the WhatsApp URL. It logs only the error and `eventId`, with
  no personal data in Vercel logs. The WhatsApp message still carries the details.
- **UI behaviour (session 2):** on `ok: true`, fire the Pixel `Lead` event with `eventId`, then
  navigate the same tab to `whatsappUrl` (not `window.open`, which in-app browsers block) and show a
  thank-you state with an "Abrir WhatsApp" button as a fallback.
- No personal data (names, phone, story) goes to Google Analytics or the browser Pixel.
- **Privacy notice:** every form shows a link to the aviso de privacidad next to the submit button
  (LFPDPPP, Mexico). That's UI (session 2); the text comes from session 6. No checkbox in the contract.

### 3. Campaign config (shape both sides use)

`getCampaign(slug, locale)` (session 3) lives in `packages/db` with the `Campaign` type, and is
re-exported from `apps/photo/src/lib/campaigns.ts`. It returns:

```ts
type Campaign = {
  slug: string; type: "giveaway" | "mini-session" | string; active: boolean;
  startsAt: string | null; endsAt: string | null;
  copy: { eyebrow?: string; title: string; intro: string; steps: string[]; rules?: string };
  images: { hero: Photo; gallery: Photo[] };
  fields: { id: string; kind: "text" | "textarea" | "date" | "month" | "tel" | "select";
            label: string; required: boolean; options?: string[] }[];
  required?: ("phone" | "weddingDate" | "venue" | "partnerName" | "message")[];  // core fields this campaign requires
  coreFields: ("name" | "partnerName" | "phone" | "weddingDate" | "venue" | "message")[];  // core fields the form shows, in order (added by session 2, 2026-12-03)
  whatsappTemplate: string;   // e.g. "Hola Oscar, queremos participar… {name} {weddingDate}"
};
```

Until the table exists, session 2 reads the same shape from a JSON fixture
(`apps/photo/src/content/campaigns/engagement-giveaway.json`) behind `apps/photo/src/lib/campaigns.ts`,
so swapping the source is one import.

## Amendment (Oscar, 2026-12-10): campaigns are switched on/off in /admin
- `/admin/campanas` lists the campaigns with an **Encender / Apagar** button (`campaigns.active`).
  The database row wins over the JSON fixture, so this is the switch that counts in production.
- A campaign that's off keeps its URL: `/landing/<slug>` shows "Esta promoción ya terminó" with a
  WhatsApp button (noindex), never a 404, because ads may still link to it (PR #28). Home and other
  pages stop featuring it. Only a slug that never existed is a 404.

## Amendment (Oscar, 2026-12-10, ADR 0011): leads are stored as anonymous metrics
- `submitLead` still validates the whole form and builds the WhatsApp message from it, but the database
  keeps only: campaign/source, locale, time, the answers to **multiple-choice** (`select`) fields,
  attribution (UTM, fbclid, Meta cookies), the hashed IP (rate limit) and a short **lead code**.
- The message ends with "Código: #K7M2" (English: "Code: #K7M2"). Oscar finds the lead by that code in
  `/admin/leads` ("Buscar") and tracks its status there. If the DB is down there's no code; WhatsApp still opens.
- The Conversions API Lead carries no name or phone: Meta matches on fbp/fbc, IP and user agent + eventID.
- Bookings back to Meta (ADR 0011 option a): when Oscar updates a lead in `/admin`, the server sends
  **Schedule** once it reaches "Llamada agendada" (video call booked, Oscar 2026-12-11) and **Purchase** (value + MXN) once it's "Apartado" with a
  booked value. Only fbp/fbc, `action_source: system_generated`, `event_id` = `<leadId>-schedule|purchase`,
  each sent once (`capi_*_sent_at`, retried if Meta fails). Check them in Events Manager → Test events
  (`META_TEST_EVENT_CODE`) before launch.

## Consequences
- + Both sessions can build in parallel against fixtures; the swap to real data is local.
- + No Vercel image-optimization usage; Cloudinary transformations stay bounded by the size list.
- + Every form, current and future, goes through one action with one schema and one set of tests.
- − Images depend on Cloudinary staying under the free credits. Watch bandwidth during ad campaigns.
- − Message keys mean the UI must keep a translation for each error code.
- Open: whether the giveaway keeps a budget field (session 4). It's a campaign `fields` entry, so no code change either way.
