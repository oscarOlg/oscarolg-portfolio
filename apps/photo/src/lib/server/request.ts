import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";

/** The visitor's IP as Vercel reports it. Never stored raw (see `hashIp`). */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/**
 * One-way hash of the IP with a secret salt, so we can count "same visitor" for rate limits
 * without keeping their IP. Without the salt, a hash of an IPv4 address is easy to reverse.
 */
export function hashIp(ip: string): string {
  const salt = process.env.LEAD_IP_SALT ?? "dev-only-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

/** Meta's browser cookies, used later by the Conversions API (session 4). */
export async function metaCookies(fbclid?: string): Promise<{ fbp: string | null; fbc: string | null }> {
  const jar = await cookies();
  const fbp = jar.get("_fbp")?.value ?? null;
  // If the Pixel hasn't set _fbc yet, Meta accepts one built from the fbclid in the URL.
  const fbc = jar.get("_fbc")?.value ?? (fbclid ? `fb.1.${Date.now()}.${fbclid}` : null);
  return { fbp, fbc };
}
