"use server";
import {
  BEST_TIMES,
  type BestTime,
  LOCATION_COSTS,
  type LocationCost,
  createLocation,
  deleteLocation,
  getDb,
  getPhoto,
  moveLocation,
  updateLocation,
} from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { isSlug, slugify } from "@/lib/admin/slug";
import { LOCATION_CATEGORIES } from "@/lib/locations";

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const isCategory = (v: unknown): v is string => LOCATION_CATEGORIES.some((c) => c.id === v);
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};

function refresh(id?: string) {
  revalidatePath("/[locale]/locaciones", "page");
  revalidatePath("/admin/locaciones");
  if (id) revalidatePath(`/admin/locaciones/${id}`);
}

function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export async function createLocationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const category = formData.get("category");
  if (!isCategory(category)) return;
  const row = await createLocation(getDb(), {
    slug: `nueva-${Date.now().toString(36)}`,
    category,
    name: "Nueva locación",
    mapsUrl: "https://maps.google.com/",
  });
  refresh();
  redirect(`/admin/locaciones/${row.id}`);
}

export type SaveLocationState = { saved?: true; errors?: Partial<Record<"name" | "slug" | "mapsUrl", string>> } | null;

export async function saveLocation(_prev: SaveLocationState, formData: FormData): Promise<SaveLocationState> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return { errors: { name: "Locación no encontrada." } };

  const name = str(formData, "name");
  const slug = str(formData, "slug") || slugify(name);
  const mapsUrl = str(formData, "mapsUrl");
  const category = formData.get("category");
  const cost = formData.get("cost");
  const bestTime = formData.get("bestTime");
  const errors: NonNullable<SaveLocationState>["errors"] = {};
  if (!name) errors.name = "El nombre es obligatorio.";
  if (!isSlug(slug)) errors.slug = "Solo minúsculas, números y guiones.";
  if (!/^https:\/\/\S+$/.test(mapsUrl)) errors.mapsUrl = "Pega el enlace completo de Google Maps (https://…).";
  if (Object.keys(errors).length || !isCategory(category)) return { errors };

  try {
    await updateLocation(getDb(), id, {
      name,
      slug,
      category,
      mapsUrl,
      cost: LOCATION_COSTS.includes(cost as LocationCost) ? (cost as LocationCost) : null,
      bestTime: BEST_TIMES.includes(bestTime as BestTime) ? (bestTime as BestTime) : null,
      noteEs: str(formData, "noteEs") || null,
      noteEn: str(formData, "noteEn") || null,
      visible: formData.get("visible") === "on",
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "Ya existe otra locación con ese identificador." } };
    throw error;
  }
  refresh(id);
  return { saved: true };
}

export async function moveLocationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const direction = formData.get("direction");
  if (!isUuid(id) || (direction !== "up" && direction !== "down")) return;
  await moveLocation(getDb(), id, direction);
  refresh();
}

/** From the photo picker: use this photo for the place (or none). */
export async function setLocationPhoto(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const photoId = formData.get("photoId");
  if (!isUuid(id)) return;
  const db = getDb();
  if (photoId === "none") await updateLocation(db, id, { photoId: null });
  else if (isUuid(photoId) && (await getPhoto(db, photoId))) await updateLocation(db, id, { photoId });
  refresh(id);
  redirect(`/admin/locaciones/${id}`);
}

export async function deleteLocationAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return;
  await deleteLocation(getDb(), id);
  refresh();
  redirect("/admin/locaciones");
}
