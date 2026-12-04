"use server";
import { PACKAGE_KINDS, type PackageKind, createPackage, getDb, getPackage, movePackage, updatePackage } from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { type PackageFormErrors, parsePackageForm } from "@/lib/admin/package-form";

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** The public page that shows packages. ISR refreshes it within 60 s anyway; this makes it immediate. */
function refreshPublicPages() {
  revalidatePath("/[locale]/bodas", "page");
  revalidatePath("/admin/paquetes");
}

export type SavePackageState = { saved?: true; errors?: PackageFormErrors } | null;

export async function savePackage(_prev: SavePackageState, formData: FormData): Promise<SavePackageState> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return { errors: { nameEs: "Paquete no encontrado." } };
  const db = getDb();
  const current = await getPackage(db, id);
  if (!current) return { errors: { nameEs: "Paquete no encontrado." } };

  const parsed = parsePackageForm(formData, current.kind);
  if (!parsed.ok) return { errors: parsed.errors };
  try {
    await updatePackage(db, id, parsed.changes);
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "Ya existe otro paquete con ese identificador." } };
    throw error;
  }
  refreshPublicPages();
  return { saved: true };
}

export async function movePackageAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const direction = formData.get("direction");
  if (!isUuid(id) || (direction !== "up" && direction !== "down")) return;
  await movePackage(getDb(), id, direction);
  refreshPublicPages();
}

export async function createPackageAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const kind = formData.get("kind");
  if (!PACKAGE_KINDS.includes(kind as PackageKind)) return;
  const created = await createPackage(getDb(), {
    service: "wedding",
    kind: kind as PackageKind,
    slug: `nuevo-${Date.now().toString(36)}`,
    nameEs: kind === "collection" ? "Nueva colección" : "Nuevo extra",
  });
  redirect(`/admin/paquetes/${created.id}`);
}

/** Postgres "unique_violation" (23505), whether the driver error is wrapped by Drizzle or not. */
function isUniqueViolation(error: unknown): boolean {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}
