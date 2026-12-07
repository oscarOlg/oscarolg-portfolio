import { getDb, getGallery } from "@oscarolg/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { movePhotoAction, savePhotoAlt, setCoverAction } from "../actions";
import { DeletePhotoButton } from "./delete-photo-button";
import { GalleryForm } from "./gallery-form";
import { Uploader } from "./uploader";

export const metadata: Metadata = { title: "Editar galería" };

export default async function EditGalleryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const gallery = await getGallery(getDb(), id);
  if (!gallery) notFound();
  const { photos, cover } = gallery;
  const missingAlt = photos.filter((p) => !p.altEs).length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin/galerias" className="inline-flex min-h-10 items-center text-sm text-neutral-600">
          ← Galerías
        </Link>
        <h1 className="text-2xl font-semibold">{gallery.titleEs}</h1>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Fotos ({photos.length})</h2>
        <Uploader galleryId={gallery.id} />
        {missingAlt > 0 && (
          <p className="mt-3 text-sm text-neutral-600">
            {missingAlt} {missingAlt === 1 ? "foto no tiene" : "fotos no tienen"} descripción. Una frase corta ayuda a Google
            y a quien usa lector de pantalla.
          </p>
        )}
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li key={p.id} className="flex flex-col overflow-hidden rounded-lg bg-white shadow-sm">
              <div className="relative aspect-square bg-neutral-200">
                <Image src={p.cloudinaryId} alt={p.altEs} fill sizes="(min-width: 640px) 33vw, 50vw" className="object-cover" />
                {cover?.id === p.id && (
                  <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs text-paper">Portada</span>
                )}
              </div>
              <div className="flex">
                <PhotoButton action={movePhotoAction} photoId={p.id} extra={{ direction: "up" }} label="↑" aria="Mover antes" disabled={i === 0} />
                <PhotoButton
                  action={movePhotoAction}
                  photoId={p.id}
                  extra={{ direction: "down" }}
                  label="↓"
                  aria="Mover después"
                  disabled={i === photos.length - 1}
                />
                <PhotoButton action={setCoverAction} photoId={p.id} label="Portada" aria="Usar como portada" disabled={cover?.id === p.id} />
                <DeletePhotoButton photoId={p.id} />
              </div>
              <details className="border-t border-neutral-100 text-sm">
                <summary className="min-h-10 cursor-pointer px-3 py-2">{p.altEs ? p.altEs : "Agregar descripción"}</summary>
                <form action={savePhotoAlt} className="flex flex-col gap-2 p-3 pt-0">
                  <input type="hidden" name="photoId" value={p.id} />
                  <input name="altEs" defaultValue={p.altEs} placeholder="Novios bailando bajo las luces" className="min-h-11 rounded border border-neutral-300 px-2 text-base" />
                  <input name="altEn" defaultValue={p.altEn} placeholder="English (opcional)" className="min-h-11 rounded border border-neutral-300 px-2 text-base" />
                  <button type="submit" className="min-h-11 rounded bg-ink text-paper">
                    Guardar
                  </button>
                </form>
              </details>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Datos de la galería</h2>
        <GalleryForm gallery={gallery} />
      </section>
    </div>
  );
}

function PhotoButton({
  action,
  photoId,
  extra = {},
  label,
  aria,
  disabled,
}: {
  action: (fd: FormData) => Promise<void>;
  photoId: string;
  extra?: Record<string, string>;
  label: string;
  aria: string;
  disabled: boolean;
}) {
  return (
    <form action={action} className="flex flex-1">
      <input type="hidden" name="photoId" value={photoId} />
      {Object.entries(extra).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" disabled={disabled} aria-label={aria} className="min-h-11 flex-1 text-sm disabled:opacity-25">
        {label}
      </button>
    </form>
  );
}
