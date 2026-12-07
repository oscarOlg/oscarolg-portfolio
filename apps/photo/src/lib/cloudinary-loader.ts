/**
 * next/image loader for Cloudinary (ADR 0008). `src` is the Cloudinary public_id
 * (e.g. "wedding/ana-luis/001", or "sanity/<asset id>" for photos imported from the old site).
 */
type LoaderArgs = { src: string; width: number; quality?: number };

export default function cloudinaryLoader({ src, width, quality }: LoaderArgs): string {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  // Next passes quality only when a component sets it. 75 is Next's own default, so treat it as auto.
  const q = quality && quality !== 75 ? `q_${quality}` : "q_auto";
  return `https://res.cloudinary.com/${cloud}/image/upload/f_auto,${q},c_limit,w_${width}/${src}`;
}
