import { getDb, getLocation } from "@oscarolg/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { LOCATION_CATEGORIES } from "@/lib/locations";
import { deleteLocationAction, setLocationPhoto } from "../actions";
import { LocationForm } from "./location-form";

export const metadata: Metadata = { title: "Editar locación" };

export default async function EditLocationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const location = await getLocation(getDb(), id);
  if (!location) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/locaciones" className="inline-flex min-h-10 items-center text-sm text-neutral-600">
          ← Locaciones
        </Link>
        <h1 className="text-2xl font-semibold">{location.name}</h1>
      </div>

      <section className="flex items-center gap-4">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-lg bg-neutral-200">
          {location.photo && <Image src={location.photo.cloudinaryId} alt={location.photo.altEs} fill sizes="112px" className="object-cover" />}
        </div>
        <div className="flex flex-col gap-2">
          <Link href={`/admin/locaciones/${id}/foto`} className="flex min-h-11 items-center rounded-lg bg-ink px-4 font-medium text-paper">
            {location.photo ? "Cambiar foto" : "Elegir foto"}
          </Link>
          {location.photo && (
            <form action={setLocationPhoto}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="photoId" value="none" />
              <button type="submit" className="min-h-10 text-sm text-neutral-600 underline">
                Quitar foto
              </button>
            </form>
          )}
        </div>
      </section>

      <LocationForm location={location} categories={LOCATION_CATEGORIES} />

      <form action={deleteLocationAction} className="border-t border-neutral-200 pt-4">
        <input type="hidden" name="id" value={id} />
        <button type="submit" className="min-h-11 text-sm text-red-700 underline">
          Borrar esta locación
        </button>
      </form>
    </div>
  );
}
