/**
 * next/image loader for Cloudinary (ADR 0008). `src` is the Cloudinary public_id.
 *
 * Temporary: until session 3 migrates the photos, fixtures point at the current Sanity CDN with a
 * full URL. Those get Sanity's own resize params. Remove that branch once Sanity is gone.
 */
type LoaderArgs = { src: string; width: number; quality?: number };

const SANITY_CDN = "https://cdn.sanity.io/";

export default function cloudinaryLoader({ src, width, quality }: LoaderArgs): string {
  if (src.startsWith(SANITY_CDN)) {
    return `${src}?w=${width}&q=${quality ?? 75}&auto=format&fit=max`;
  }
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  // Next passes quality only when a component sets it. 75 is Next's own default, so treat it as auto.
  const q = quality && quality !== 75 ? `q_${quality}` : "q_auto";
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,${q},c_limit,w_${width}/${src}`;
}
