/**
 * Launch switches. Google indexing is OFF until the domain switch: set SITE_INDEXING=on in Vercel
 * (Production only) when www.oscarolgphoto.com points at this app. Previews stay noindex.
 */
export const SITE_URL = "https://www.oscarolgphoto.com";

export function isIndexable(): boolean {
  return process.env.SITE_INDEXING === "on";
}
