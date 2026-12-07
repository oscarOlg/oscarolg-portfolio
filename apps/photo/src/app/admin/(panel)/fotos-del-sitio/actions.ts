"use server";
import { addPhotoToSlot, getDb, movePhotoInSlot, removePhotoFromSlot } from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/server";
import { isSlot } from "./slots";

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

function refresh() {
  revalidatePath("/[locale]", "layout"); // home, /bodas and /portafolio read these spots
  revalidatePath("/admin", "layout");
}

/** "Mostrar en" checkboxes on a gallery photo: one form with every spot ticked or not. */
export async function setPhotoSlots(formData: FormData): Promise<void> {
  await requireAdmin();
  const photoId = formData.get("photoId");
  if (!isUuid(photoId)) return;
  const wanted = new Set(formData.getAll("slot").filter(isSlot));
  const current = new Set(formData.getAll("current").filter(isSlot));
  const db = getDb();
  for (const slot of wanted) if (!current.has(slot)) await addPhotoToSlot(db, slot, photoId);
  for (const slot of current) if (!wanted.has(slot)) await removePhotoFromSlot(db, slot, photoId);
  refresh();
}

export async function moveInSlot(formData: FormData): Promise<void> {
  await requireAdmin();
  const photoId = formData.get("photoId");
  const slot = formData.get("slot");
  const direction = formData.get("direction");
  if (!isUuid(photoId) || !isSlot(slot) || (direction !== "up" && direction !== "down")) return;
  await movePhotoInSlot(getDb(), slot, photoId, direction);
  refresh();
}

export async function removeFromSlot(formData: FormData): Promise<void> {
  await requireAdmin();
  const photoId = formData.get("photoId");
  const slot = formData.get("slot");
  if (!isUuid(photoId) || !isSlot(slot)) return;
  await removePhotoFromSlot(getDb(), slot, photoId);
  refresh();
}
