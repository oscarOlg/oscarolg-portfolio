"use server";
import {
  GALLERY_TYPES,
  type GalleryType,
  addPhoto,
  createGallery,
  deletePhoto,
  getDb,
  getGallery,
  getPhoto,
  movePhoto,
  placePhotosAtEnd,
  setGalleryCover,
  updateGallery,
  updatePhoto,
} from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { isSlug, photoIdFromFileName, slugify } from "@/lib/admin/slug";
import { CloudinaryNotConfiguredError, type SignedUpload, destroyImage, signImageUpload } from "@/lib/server/cloudinary";

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const isType = (v: unknown): v is GalleryType => GALLERY_TYPES.includes(v as GalleryType);
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

/** Public pages that may show gallery photos. Small site: refresh them all. */
function refresh(galleryId?: string) {
  revalidatePath("/[locale]", "layout");
  revalidatePath("/admin/galerias");
  if (galleryId) revalidatePath(`/admin/galerias/${galleryId}`);
}

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

// ---- Galleries -------------------------------------------------------------------------------

export async function createGalleryAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const titleEs = str(formData, "titleEs");
  const type = formData.get("type");
  if (!titleEs || !isType(type)) return;
  const db = getDb();
  const base = slugify(titleEs) || "galeria";
  // "ana-luis", then "ana-luis-2", "ana-luis-3"… if the name is taken.
  let id: string | null = null;
  for (let n = 1; n < 50 && !id; n++) {
    try {
      id = (await createGallery(db, { slug: n === 1 ? base : `${base}-${n}`, type, titleEs })).id;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  refresh();
  // Outside the try: redirect() works by throwing, so it must not be caught.
  if (id) redirect(`/admin/galerias/${id}`);
}

export type SaveGalleryState = { saved?: true; errors?: Partial<Record<"titleEs" | "slug" | "date", string>> } | null;

export async function saveGallery(_prev: SaveGalleryState, formData: FormData): Promise<SaveGalleryState> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return { errors: { titleEs: "Galería no encontrada." } };

  const errors: NonNullable<SaveGalleryState>["errors"] = {};
  const titleEs = str(formData, "titleEs");
  const slug = str(formData, "slug");
  const date = str(formData, "date");
  const type = formData.get("type");
  if (!titleEs) errors.titleEs = "El título es obligatorio.";
  if (!isSlug(slug)) errors.slug = "Solo minúsculas, números y guiones (ej. ana-luis).";
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.date = "Fecha no válida.";
  if (Object.keys(errors).length || !isType(type)) return { errors };

  try {
    await updateGallery(getDb(), id, {
      titleEs,
      titleEn: str(formData, "titleEn") || null,
      slug,
      type,
      venue: str(formData, "venue") || null,
      date: date || null,
      descriptionEs: str(formData, "descriptionEs") || null,
      descriptionEn: str(formData, "descriptionEn") || null,
      published: formData.get("published") === "on",
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "Ya existe otra galería con esa dirección." } };
    throw error;
  }
  refresh(id);
  return { saved: true };
}

// ---- Uploads (browser → Cloudinary directly) -------------------------------------------------

export type SignUploadResult = ({ ok: true } & SignedUpload) | { ok: false; error: string };

/** Step 1: permission for the iPad to upload one file straight to Cloudinary. */
export async function signPhotoUpload(galleryId: string, fileName: string): Promise<SignUploadResult> {
  await requireAdmin();
  if (!isUuid(galleryId)) return { ok: false, error: "Galería no encontrada." };
  const gallery = await getGallery(getDb(), galleryId);
  if (!gallery) return { ok: false, error: "Galería no encontrada." };
  try {
    const signed = signImageUpload(`${gallery.type}/${gallery.slug}/${photoIdFromFileName(fileName)}`);
    return { ok: true, ...signed };
  } catch (error) {
    if (error instanceof CloudinaryNotConfiguredError) return { ok: false, error: "Falta configurar Cloudinary." };
    throw error;
  }
}

/** Step 2: after Cloudinary accepted the file, record it in the gallery. */
export async function savePhoto(
  galleryId: string,
  upload: { publicId: string; width: number; height: number },
): Promise<{ ok: boolean }> {
  await requireAdmin();
  if (!isUuid(galleryId)) return { ok: false };
  const db = getDb();
  const gallery = await getGallery(db, galleryId);
  // Only accept files inside this gallery's folder (the one we signed for).
  if (!gallery || !upload.publicId.startsWith(`${gallery.type}/${gallery.slug}/`)) return { ok: false };
  if (!Number.isInteger(upload.width) || !Number.isInteger(upload.height)) return { ok: false };
  await addPhoto(db, galleryId, { cloudinaryId: upload.publicId, width: upload.width, height: upload.height });
  refresh(galleryId);
  return { ok: true };
}

/** Step 3, after a batch: put the new photos in file-name order (Lightroom's export order). */
export async function orderUploadedPhotos(galleryId: string, publicIds: string[]): Promise<void> {
  await requireAdmin();
  if (!isUuid(galleryId) || !Array.isArray(publicIds)) return;
  await placePhotosAtEnd(getDb(), galleryId, publicIds.filter((id) => typeof id === "string").slice(0, 2000));
  refresh(galleryId);
}

// ---- Photo actions ---------------------------------------------------------------------------

/** Reads the photo the form points at. Callers check the login first (requireAdmin) themselves. */
async function photoFromForm(formData: FormData) {
  const id = formData.get("photoId");
  if (!isUuid(id)) return null;
  return getPhoto(getDb(), id);
}

export async function movePhotoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const photo = await photoFromForm(formData);
  const direction = formData.get("direction");
  if (!photo || (direction !== "up" && direction !== "down")) return;
  await movePhoto(getDb(), photo.id, direction);
  refresh(photo.galleryId);
}

export async function setCoverAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const photo = await photoFromForm(formData);
  if (!photo) return;
  await setGalleryCover(getDb(), photo.galleryId, photo.id);
  refresh(photo.galleryId);
}

export async function savePhotoAlt(formData: FormData): Promise<void> {
  await requireAdmin();
  const photo = await photoFromForm(formData);
  if (!photo) return;
  await updatePhoto(getDb(), photo.id, {
    altEs: str(formData, "altEs").slice(0, 300),
    altEn: str(formData, "altEn").slice(0, 300),
  });
  refresh(photo.galleryId);
}

export async function deletePhotoAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const photo = await photoFromForm(formData);
  if (!photo) return;
  await deletePhoto(getDb(), photo.id);
  // Also remove the file from Cloudinary so it stops using storage. If that fails, the photo is
  // already gone from the site; the orphan file can be deleted in the Media Library.
  const removed = await destroyImage(photo.cloudinaryId).catch(() => false);
  if (!removed) console.error("[galleries] Cloudinary delete failed", { publicId: photo.cloudinaryId });
  refresh(photo.galleryId);
}
