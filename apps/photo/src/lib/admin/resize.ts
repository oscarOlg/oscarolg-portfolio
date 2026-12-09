// Shrinks a photo in the browser before upload (iPad). Why:
// - Cloudinary's free plan refuses files over 10 MB or 25 megapixels; Lightroom exports often are.
// - Re-drawing on a canvas drops EXIF, including GPS location, so no home address leaks.
// - A 2560 px JPEG is ~1–2 MB: fast on mobile data, and plenty for any screen.

export const MAX_EDGE = 2560;

/** Target size that fits within maxEdge × maxEdge, keeping proportions. Never enlarges. */
export function fitWithin(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Browser only. Returns a JPEG blob at most MAX_EDGE on its long side, upright, without metadata. */
export async function resizeForUpload(file: File, quality = 0.9): Promise<{ blob: Blob; width: number; height: number }> {
  // "from-image" applies the camera's rotation flag, so portrait photos stay portrait.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not available");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("Could not encode JPEG");
  return { blob, width, height };
}
