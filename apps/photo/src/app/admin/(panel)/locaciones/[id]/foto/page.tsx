import { getDb, getLocation, listAllPhotos } from "@oscarolg/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { setLocationPhoto } from "../../actions";

export const metadata: Metadata = { title: "Elegir foto" };

/** Photo picker: every uploaded photo, grouped by gallery. Tap one to use it. */
export default async function PickLocationPhotoPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getDb();
  const [location, photos] = await Promise.all([getLocation(db, id), listAllPhotos(db)]);
  if (!location) notFound();

  const byGallery = new Map<string, typeof photos>();
  for (const p of photos) byGallery.set(p.galleryTitle, [...(byGallery.get(p.galleryTitle) ?? []), p]);

  return (
    <>
      <Link href={`/admin/locaciones/${id}`} className="inline-flex min-h-10 items-center text-sm text-neutral-600">
        ← {location.name}
      </Link>
      <h1 className="mb-4 text-2xl font-semibold">Elige una foto</h1>
      {photos.length === 0 ? (
        <p className="text-neutral-600">
          Todavía no hay fotos. Súbelas primero en{" "}
          <Link href="/admin/galerias" className="underline">
            Galerías
          </Link>
          .
        </p>
      ) : (
        [...byGallery.entries()].map(([title, list]) => (
          <section key={title} className="mb-6">
            <h2 className="mb-2 font-semibold">{title}</h2>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {list.map((p) => (
                <li key={p.id}>
                  <form action={setLocationPhoto}>
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="photoId" value={p.id} />
                    <button type="submit" aria-label={`Usar ${p.altEs || "esta foto"}`} className="relative block aspect-square w-full overflow-hidden rounded-lg bg-neutral-200">
                      <Image src={p.cloudinaryId} alt={p.altEs} fill sizes="25vw" className="object-cover" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}
