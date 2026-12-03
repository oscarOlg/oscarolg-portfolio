# ADR 0009: Admin login with one password and a signed cookie (no auth library)

- **Status:** Accepted (session 3, 2026-12-03)

## Context
`/admin` has exactly one user (Oscar), mostly on his iPad. The plan listed Auth.js or Better Auth.
Both are built for many users, sign-up, OAuth providers and account linking. Better Auth also adds
four tables (user, session, account, verification). We need none of that, and every extra moving part
is something one person has to maintain. Nobody else should ever be able to log in.

## Options considered
1. **Better Auth / Auth.js, email + password, sign-up disabled.** Well tested, but heavier: extra
   tables, config and upgrades, and most of it unused.
2. **Passkeys only.** Nicest on the iPad, but recovering from a lost device is harder, and it adds a
   library anyway. Could be added later.
3. **One password in an env var + signed session cookie.** About 100 lines using only `node:crypto`
   and Web Crypto. Every line is readable and tested.

## Decision
Option 3.
- **Password:** stored only as a scrypt hash in `ADMIN_PASSWORD_HASH`
  (`pnpm --filter photo admin:hash-password` makes it). Format `scrypt:N:r:p:salt:hash`, with no `$`
  because Next.js expands `$NAME` in `.env` files. Checked in constant time.
- **Session:** cookie `admin_session` = `payload.signature`, where the signature is HMAC-SHA256 with
  `AUTH_SECRET`. It lasts 30 days and is `HttpOnly`, `Secure` (in production), `SameSite=Lax` and
  `Path=/admin`. No session table. **Changing `AUTH_SECRET` logs out every device.**
- **Checks in three places:** `src/proxy.ts` (redirects to `/admin/login`), the `(panel)` layout, and
  `requireAdmin()` at the top of every admin page and admin Server Action. Server Actions can be called
  directly, so the proxy alone isn't enough.
- **Brute force:** after 5 failed logins from the same hashed IP in 15 minutes, login is refused
  (`rate_limit_hits` table). scrypt makes each guess slow anyway.
- **Not indexed:** `X-Robots-Tag: noindex, nofollow` on `/admin/*` plus `robots` metadata.
- **Later, for Claude:** the admin API (`/api/admin/*`) will use a separate bearer token
  (`ADMIN_API_TOKEN`). It will not reuse the cookie.

## Consequences
- + No auth dependency, no extra tables, easy to explain in the case study.
- + Works the same on Vercel and Cloudflare (Web Crypto + `node:crypto` only).
- − No "log out other devices" except rotating `AUTH_SECRET`. No 2FA. Acceptable for one user; switch to
  Better Auth or passkeys if a second admin is ever needed.
- − If the password leaks, change it by generating a new hash and rotating `AUTH_SECRET` in Vercel.
