# Ad tracking & the Meta Conversions API — in plain terms

## The problem
Meta's algorithm shows your ads to people who look like those who **converted** before.
It only learns from conversions it can *see*. If it sees few of them, it targets badly and your
cost per lead goes up.

## Pixel (what you have now)
A script in the visitor's **browser** that tells Meta "this person viewed the page / sent the form".
It gets blocked or loses data on iPhones (Apple's tracking prompt), with ad blockers, and in some
in-app browsers. A noticeable share of real leads never reaches Meta.

## Conversions API (CAPI)
Your **server** tells Meta directly: "a lead happened, here's the event". Browsers can't block it.
Best practice is to send **both** Pixel and CAPI with the same `event_id` so Meta counts the event
once ("deduplication") but has two chances to receive it.

What the server sends (hashed, never in plain text): email/phone if given, plus the `fbp`/`fbc`
cookies that connect the lead to the ad click.

## Your special case: WhatsApp
Most of your conversions happen **inside WhatsApp**, not on the website. Two layers:

1. **Website leads** — form submit / WhatsApp button click → `Lead` / `Contact` event via Pixel + CAPI.
2. **What happens after** — when a lead actually books, send a `Purchase`-type event (with the
   value of the package) from your `/admin` leads page when you mark it "booked". Meta then
   optimizes for people who *book*, not just people who message. Meta also offers ways to
   attribute conversations from click-to-WhatsApp ads; session 4 will check what fits your account.

## What you'll be able to answer afterwards
- Which campaign / ad brought the couples who **booked**?
- Real cost per booked wedding (spend ÷ bookings), not just cost per message.

## Privacy
You'll need a privacy notice (aviso de privacidad) that mentions this tracking — see session 6.
