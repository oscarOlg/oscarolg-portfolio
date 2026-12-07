import "server-only";
import { createHash } from "node:crypto";

// Cloudinary signed uploads (ADR 0002/0008). The API secret never leaves the server: we sign a
// short list of upload parameters, and the browser sends the file straight to Cloudinary with
// that signature. Cloudinary rejects signatures older than one hour.

export class CloudinaryNotConfiguredError extends Error {
  constructor() {
    super("Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.");
    this.name = "CloudinaryNotConfiguredError";
  }
}

function config() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new CloudinaryNotConfiguredError();
  return { cloudName, apiKey, apiSecret };
}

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

export type SignedUpload = { url: string; fields: Record<string, string> };

/** Everything the browser needs to upload one image to `publicId` (e.g. "wedding/ana-luis/0123"). */
export function signImageUpload(publicId: string, nowMs = Date.now()): SignedUpload {
  const { cloudName, apiKey, apiSecret } = config();
  const folder = publicId.split("/").slice(0, -1).join("/");
  const params = {
    public_id: publicId,
    asset_folder: folder, // where it shows in the Cloudinary Media Library
    overwrite: "true", // re-uploading a photo with the same name replaces it
    timestamp: Math.floor(nowMs / 1000),
  };
  const signature = signParams(params, apiSecret);
  return {
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), api_key: apiKey, signature },
  };
}

/** Deletes an image from Cloudinary (and its cached sizes). Best effort: returns false on failure. */
export async function destroyImage(publicId: string): Promise<boolean> {
  const { cloudName, apiKey, apiSecret } = config();
  const params = { public_id: publicId, invalidate: "true", timestamp: Math.floor(Date.now() / 1000) };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: apiKey,
    signature: signParams(params, apiSecret),
  });
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, { method: "POST", body });
    const json = (await res.json()) as { result?: string };
    return res.ok && (json.result === "ok" || json.result === "not found");
  } catch {
    return false;
  }
}
