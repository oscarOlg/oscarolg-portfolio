import { DatabaseNotConfiguredError, type LocationWithPhoto, getDb, listLocations } from "@oscarolg/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/server";
import { LOCATION_CATEGORIES } from "@/lib/locations";
import { createLocationAction, moveLocationAction } from "./actions";

export const metadata: Metadata = { title: "Locaciones" };

export default async function LocationsAdminPage() {
  await requireAdmin();
  let rows: LocationWithPhoto[];
  try {
    rows = await listLocations(getDb());
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Locaciones</h1>
      <p className="mb-6 text-sm text-neutral-600">Lo que se ve en /locaciones. Toca una para editarla o elegir su foto.</p>
      <div className="flex flex-col gap-8">
        {LOCATION_CATEGORIES.map((cat) => {
          const list = rows.filter((r) => r.category === cat.id);
          return (
            <section key={cat.id}>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-lg font-semibold">{cat.name}</h2>
                <form action={createLocationAction}>
                  <input type="hidden" name="category" value={cat.id} />
                  <button type="submit" className="min-h-11 rounded-lg bg-white px-4 text-sm font-medium">
                    + Agregar
                  </button>
                </form>
              </div>
              {list.length === 0 ? (
                <p className="text-sm text-neutral-600">Sin locaciones.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {list.map((l, i) => (
                    <li key={l.id} className="flex items-stretch rounded-lg bg-white shadow-sm">
                      <Link href={`/admin/locaciones/${l.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3 active:bg-neutral-50">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded bg-neutral-200">
                          {l.photo && <Image src={l.photo.cloudinaryId} alt="" fill sizes="48px" className="object-cover" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{l.name}</span>
                          <span className="text-xs text-neutral-600">
                            {l.photo ? "Con foto" : "Sin foto"}
                            {!l.visible && " · Oculta"}
                          </span>
                        </span>
                      </Link>
                      <div className="flex flex-col border-l border-neutral-100">
                        {(["up", "down"] as const).map((dir) => (
                          <form key={dir} action={moveLocationAction} className="flex flex-1">
                            <input type="hidden" name="id" value={l.id} />
                            <input type="hidden" name="direction" value={dir} />
                            <button
                              type="submit"
                              aria-label={dir === "up" ? "Subir" : "Bajar"}
                              disabled={dir === "up" ? i === 0 : i === list.length - 1}
                              className="min-h-11 min-w-12 flex-1 disabled:opacity-25"
                            >
                              {dir === "up" ? "↑" : "↓"}
                            </button>
                          </form>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
