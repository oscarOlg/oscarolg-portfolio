/** "Ana & Luis — Boda en Juárez" → "ana-luis-boda-en-juarez". Accents removed, max 60 chars. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

export const isSlug = (value: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);

/** Photo file name → the last part of its Cloudinary public_id ("IMG_0123 (1).jpg" → "img-0123-1"). */
export function photoIdFromFileName(fileName: string): string {
  return slugify(fileName.replace(/\.[a-z0-9]+$/i, "")) || `foto-${Date.now().toString(36)}`;
}
