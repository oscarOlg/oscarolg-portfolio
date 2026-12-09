import { DatabaseNotConfiguredError, type Photo, getDb, listSlotPhotos } from "@oscarolg/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/server";
import { moveInSlot, removeFromSlot } from "./actions";
import { SLOT_INFO } from "./slots";

export const metadata: Metadata = { title: "Fotos del sitio" };

export default async function SitePhotosPage() {
  await requireAdmin();
  let slots: (typeof SLOT_INFO[number] & { photos: Photo[] })[];
  try {
    const db = getDb();
    slots = await Promise.all(SLOT_INFO.map(async (s) => ({ ...s, photos: await listSlotPhotos(db, s.slot) })));
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Fotos del sitio</h1>
      <p className="mb-6 text-sm text-neutral-600">
        Qué foto aparece en cada parte del sitio. Para agregar, abre una{" "}
        <Link href="/admin/galerias" className="underline">
          galería
        </Link>{" "}
        y usa «Mostrar en». Si un espacio está vacío, el sitio usa sus fotos de siempre.
      </p>
      <div className="flex flex-col gap-8">
        {slots.map((s) => (
          <section key={s.slot}>
            <h2 className="font-semibold">{s.label}</h2>
            <p className="mb-2 text-xs text-neutral-600">
              {s.hint} · {s.photos.length === 0 ? "vacío (usa las fotos de siempre)" : `${s.photos.length} elegida(s)`}
            </p>
            {s.photos.length > 0 && (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {s.photos.map((p, i) => (
                  <li key={p.id} className="overflow-hidden rounded-lg bg-white shadow-sm">
                    <div className="relative aspect-square bg-neutral-200">
                      <Image src={p.cloudinaryId} alt={p.altEs} fill sizes="25vw" className="object-cover" />
                    </div>
                    <div className="flex">
                      {!s.single && (
                        <>
                          <SlotButton action={moveInSlot} slot={s.slot} photoId={p.id} direction="up" label="↑" aria="Antes" disabled={i === 0} />
                          <SlotButton
                            action={moveInSlot}
                            slot={s.slot}
                            photoId={p.id}
                            direction="down"
                            label="↓"
                            aria="Después"
                            disabled={i === s.photos.length - 1}
                          />
                        </>
                      )}
                      <SlotButton action={removeFromSlot} slot={s.slot} photoId={p.id} label="✕" aria="Quitar de aquí" />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}

function SlotButton(props: {
  action: (fd: FormData) => Promise<void>;
  slot: string;
  photoId: string;
  direction?: "up" | "down";
  label: string;
  aria: string;
  disabled?: boolean;
}) {
  return (
    <form action={props.action} className="flex flex-1">
      <input type="hidden" name="slot" value={props.slot} />
      <input type="hidden" name="photoId" value={props.photoId} />
      {props.direction && <input type="hidden" name="direction" value={props.direction} />}
      <button type="submit" disabled={props.disabled} aria-label={props.aria} className="min-h-11 flex-1 disabled:opacity-25">
        {props.label}
      </button>
    </form>
  );
}
