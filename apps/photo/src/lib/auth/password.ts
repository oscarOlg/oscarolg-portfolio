// Password hashing for the single admin user (ADR 0009). Web Crypto only, so it runs on Cloudflare
// Workers, in Node 24 (`scripts/hash-password.ts`) and in tests, and uses only erasable TypeScript.
//
// PBKDF2-SHA256, 20,000 iterations (~4 ms of CPU). Hosting is Cloudflare Workers Free (ADR 0007),
// which stops any request using more than 10 ms of CPU, so slower hashes (scrypt took ~40 ms)
// would make every login fail. The hash only matters if the secret leaks; online guessing is
// limited to 5 tries per 15 min, and the setup screen requires 12+ characters.
// Future upgrade: passkeys (signature check, almost no CPU). The format names the algorithm and
// iterations, so a stronger setting can be added later without breaking existing hashes.

const ITERATIONS = 20_000;
const KEY_BITS = 256;
const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password.normalize("NFKC")), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, KEY_BITS);
  return new Uint8Array(bits);
}

/**
 * Returns `pbkdf2-sha256:<iterations>:<salt>:<hash>` (base64url). No `$` on purpose: Next.js expands
 * `$NAME` inside .env files, which would silently corrupt the hash.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return ["pbkdf2-sha256", ITERATIONS, toBase64Url(salt), toBase64Url(hash)].join(":");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, iterations, salt, hash] = stored.split(":");
  const n = Number(iterations);
  // Iterations are bounded so a tampered hash can't make a login burn CPU.
  if (algo !== "pbkdf2-sha256" || !Number.isInteger(n) || n < 1000 || n > 100_000 || !salt || !hash) return false;
  let expected: Uint8Array;
  let saltBytes: Uint8Array<ArrayBuffer>;
  try {
    expected = fromBase64Url(hash);
    saltBytes = fromBase64Url(salt);
  } catch {
    return false;
  }
  const actual = await derive(password, saltBytes, n);
  // Constant-time compare: the time taken doesn't reveal how many bytes matched.
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i]! ^ expected[i]!;
  return diff === 0;
}
