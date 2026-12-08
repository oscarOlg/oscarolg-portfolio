// Signed session token for the admin cookie (ADR 0009). Uses Web Crypto only, so it runs in
// `middleware.ts` (edge) as well as in Server Components.
//
// Format: `<payload>.<signature>`, both base64url. The payload is `{"exp":<unix seconds>}`.
// The signature is HMAC-SHA256(payload, AUTH_SECRET): without the secret nobody can make a
// valid token, and changing the payload (e.g. a later expiry) breaks the signature.

export const SESSION_COOKIE = "admin_session";
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days: Oscar stays logged in on his iPad

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> | null {
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

function key(secret: string): Promise<CryptoKey> {
  if (secret.length < 32) throw new Error("AUTH_SECRET must be at least 32 characters");
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

export async function createSessionToken(secret: string, nowMs = Date.now()): Promise<string> {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ exp: Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS })));
  const signature = await crypto.subtle.sign("HMAC", await key(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(token: string | undefined, secret: string | undefined, nowMs = Date.now()): Promise<boolean> {
  if (!token || !secret) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const sigBytes = fromBase64Url(signature);
  if (!sigBytes) return false;

  // crypto.subtle.verify compares in constant time.
  const valid = await crypto.subtle.verify("HMAC", await key(secret), sigBytes, encoder.encode(payload));
  if (!valid) return false;

  const json = fromBase64Url(payload);
  if (!json) return false;
  try {
    const { exp } = JSON.parse(new TextDecoder().decode(json)) as { exp?: unknown };
    return typeof exp === "number" && exp * 1000 > nowMs;
  } catch {
    return false;
  }
}
