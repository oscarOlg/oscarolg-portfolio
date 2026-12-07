// Cloudinary request signing, without "server-only", so scripts (scripts/import-sanity.ts) can use
// it too. Never import this from a client component: callers pass the API secret.
import { createHash } from "node:crypto";

/**
 * Cloudinary's signature: parameters sorted by name, joined as `a=1&b=2`, the API secret appended,
 * then SHA-1. `file`, `cloud_name`, `resource_type` and `api_key` are never signed.
 */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .filter((k) => !["file", "cloud_name", "resource_type", "api_key"].includes(k) && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}
