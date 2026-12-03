// Password hashing for the single admin user (ADR 0009). Uses only node:crypto and erasable
// TypeScript, so `scripts/hash-password.ts` can run it directly with Node 24.
//
// scrypt is a deliberately slow, memory-hard hash: checking one guess takes ~50 ms, so guessing
// millions of passwords is impractical even if the hash leaks.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const N = 16384; // CPU/memory cost
const R = 8;
const P = 1;
const KEYLEN = 64;

function derive(password: string, salt: Buffer, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

/**
 * Returns `scrypt:N:r:p:<salt>:<hash>` (base64url). No `$` on purpose: Next.js expands `$NAME`
 * inside .env files, which would silently corrupt the hash.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return ["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join(":");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, n, r, p, salt, hash] = stored.split(":");
  if (algo !== "scrypt" || !n || !r || !p || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"), Number(n), Number(r), Number(p));
  // Constant-time compare: the time taken doesn't reveal how many bytes matched.
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
