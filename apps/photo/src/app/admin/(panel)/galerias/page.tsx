import { DatabaseNotConfiguredError, GALLERY_TYPES, type Gallery, getDb, listGalleries } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/server";
import { createGalleryAction } from "./actions";
import { TYPE_LABELS } from "./labels";

export const metadata: Metadata = { title: "Galerías" };

export default async function GalleriesPage() {
  await requireAdmin();
  let rows: (Gallery & { photoCount: number })[];
  try {
    rows = await listGalleries(getDb());
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Galerías</h1>

      <form action={createGalleryAction} className="mb-8 flex flex-col gap-3 rounded-lg bg-white p-4 shadow-sm sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-sm font-medium">Nueva galería</span>
          <input name="titleEs" required placeholder="Ana & Luis" className="min-h-12 rounded-lg border border-neutral-300 px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Tipo</span>
          <select name="type" defaultValue="wedding" className="min-h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base">
            {GALLERY_TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="min-h-12 rounded-lg bg-ink px-5 font-medium text-paper">
          Crear
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="text-neutral-600">Todavía no hay galerías.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((g) => (
            <li key={g.id}>
              <Link href={`/admin/galerias/${g.id}`} className="flex items-center justify-between gap-3 rounded-lg bg-white p-4 shadow-sm active:bg-neutral-50">
                <span>
                  <span className="block font-medium">{g.titleEs}</span>
                  <span className="text-sm text-neutral-600">
                    {TYPE_LABELS[g.type]} · {g.photoCount} {g.photoCount === 1 ? "foto" : "fotos"}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${g.published ? "bg-green-100 text-green-900" : "bg-neutral-200 text-neutral-700"}`}
                >
                  {g.published ? "Publicada" : "Borrador"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
