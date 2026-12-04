# ADR 0010: Client galleries: replace Pixieset with our own (phase 2)

- **Status:** Accepted by Oscar (2026-12-04, via the planning session). Build in session 3 **phase 2**,
  after lead capture and the website galleries. Supersedes "Keep Pixieset" in ADR 0002 and the master plan.

## Context
Client delivery (weddings and sessions) runs on a paid Pixieset plan, billed monthly. Oscar wants to
deliver from his own site and cancel Pixieset after 2–3 successful pilot deliveries. The site already has
Postgres (ADR 0002) and an admin (ADR 0009), so most of the pieces exist.

Volumes:
- Wedding: 600–900 photos at ~12–15 MB each, about 8–13 GB.
- Session: 50–100 photos, about 1 GB.
- Galleries stay online 6 months, so about **50 GB** is online at any time.

## Decision
- **Files:** Cloudflare R2, in a **private** bucket (no public access). Nobody gets a permanent link.
  The app hands out short-lived signed URLs (presigned GET) after the gallery password check.
- **Postgres** stores only metadata: galleries, photos (keys, sizes, order), favorites, activity.
- **Uploads from the iPad:** go straight from the browser to R2 with presigned **multipart** uploads,
  never through our server. That gets around serverless request-size limits, and a failed part can be
  retried on a weak connection.
- **Viewing sizes:** full-resolution files (12–15 MB) are too heavy for a phone. During upload, the
  browser also makes a ~2048 px viewing copy and a ~400 px thumbnail (canvas resize) and uploads those
  to R2 too. This adds no cost. Cloudinary is not used here: its free credits (ADR 0002) are for the
  public site, and 50 GB would exhaust them.
- **Backup and expiry:** we don't copy files from the server to Drive. Oscar's Lightroom export folder
  already syncs to Google Drive through the Drive app, and that is the backup. When a gallery expires,
  the app deletes its R2 objects (a daily scheduled job). To reopen it, re-upload from Drive.

### Must have (phase 2)
- Private link plus password per couple (hashed like the admin password, ADR 0009). The gallery is
  mobile-first and never indexed.
- Download one photo at a time, or "download all" as one or more ZIPs that Oscar exports from
  Lightroom and uploads. The server doesn't build the ZIPs.
- Galleries expire after 6 months. Oscar can extend one from /admin.
- **Favorites:** the couple marks photos and submits their selection. Oscar gets the list of file names
  to paste into a Lightroom filter, the same way he works with Pixieset.

### Also wanted (phase 2, after the must-haves)
- Activity log: views and downloads per gallery, shown in /admin.
- Emails: "your gallery is ready", "favorites submitted" (to Oscar), and an expiry reminder 2 weeks before.
  The email provider is not chosen yet. Check its free tier and record it here before building.
- A video section: highlight films as MP4 on R2, played with `<video>` from a signed URL. R2 supports
  range requests, so the video can start before it has fully downloaded.

### Later (not phase 2)
- A live photo-booth gallery: guests scan a QR code and see their photos within minutes. It would
  reuse the gallery pieces.

## R2 free tier and pricing (checked 2026-12-04; recheck before building)
| Item | Free each month | Then |
|---|---|---|
| Storage (Standard) | 10 GB | US$0.015 per GB-month |
| Class A ops (writes, lists, multipart parts) | 1 million | US$4.50 per million |
| Class B ops (reads: GetObject, HeadObject) | 10 million | US$0.36 per million |
| Egress (downloads to visitors) | Free | Free |
| Deletes | Free | Free |

Our estimate: about 50 GB online is about US$0.60 a month for storage. A 900-photo wedding uploads
roughly 3 files × 900 plus the ZIP parts, a few thousand Class A ops. Views are Class B reads, far under
10 million. So the expected bill is under US$1 a month, compared with the Pixieset plan.
Sources: developers.cloudflare.com/r2/pricing (operation rates); third-party summaries for the free tier.
Cloudflare asks for a payment method to enable R2, even on the free tier.

## Consequences
- \+ Pixieset can be cancelled after the pilots. Clients see Oscar's own brand end to end, and it's a
  strong full-stack piece for the portfolio (multipart uploads, signed URLs, scheduled jobs).
- \- We now own the reliability of client delivery. Mitigations: Drive is the backup, and Pixieset stays
  active until 2–3 pilot deliveries have gone well.
- \- Another provider account with a payment method on file (Cloudflare). **Ask Oscar before creating any
  Cloudflare resources.**
- Hosting (ADR 0007): the gallery pages and the daily expiry job run on the same app. A Vercel Hobby cron
  runs at most once a day, which is enough for expiry.
- Estimate: must-haves about 2–3 weeks. Activity log, emails and video add about 1 week. So 3–4 weeks in
  total, plus pilot time with real couples.
