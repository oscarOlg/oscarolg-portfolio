import { DatabaseNotConfiguredError, type Package, getDb, listPackages } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/server";
import { formatMxn } from "@/lib/wedding-offer";
import { createPackageAction, movePackageAction } from "./actions";

export const metadata: Metadata = { title: "Paquetes" };

export default async function PackagesPage() {
  await requireAdmin();
  let rows: Package[];
  try {
    rows = await listPackages(getDb(), "wedding");
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Paquetes de boda</h1>
      <p className="mb-6 text-sm text-neutral-600">
        Lo que se ve en /bodas. Los cambios aparecen en el sitio en menos de un minuto.
      </p>
      <PackageList title="Colecciones" kind="collection" rows={rows.filter((r) => r.kind === "collection")} />
      <PackageList title="Extras" kind="extra" rows={rows.filter((r) => r.kind === "extra")} />
    </>
  );
}

function PackageList({ title, kind, rows }: { title: string; kind: Package["kind"]; rows: Package[] }) {
  return (
    <section className="mb-8">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <form action={createPackageAction}>
          <input type="hidden" name="kind" value={kind} />
          <button type="submit" className="min-h-11 rounded-lg bg-white px-4 text-sm font-medium">
            + Agregar
          </button>
        </form>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-600">Todavía no hay ninguno.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((p, i) => (
            <li key={p.id} className="flex items-stretch gap-2 rounded-lg bg-white shadow-sm">
              <Link href={`/admin/paquetes/${p.id}`} className="flex min-w-0 flex-1 flex-col justify-center p-4 active:bg-neutral-50">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {p.nameEs}
                  {p.highlighted && <Badge className="bg-amber-100 text-amber-900">La más elegida</Badge>}
                  {!p.visible && <Badge className="bg-neutral-200 text-neutral-700">Oculto</Badge>}
                </span>
                <span className="text-sm text-neutral-600">
                  {p.hours ? `${p.hours} h · ` : ""}
                  {p.priceMxn !== null ? formatMxn(p.priceMxn, "es") : "Sin precio (a consultar)"}
                </span>
              </Link>
              <div className="flex flex-col border-l border-neutral-100">
                <MoveButton id={p.id} direction="up" disabled={i === 0} />
                <MoveButton id={p.id} direction="down" disabled={i === rows.length - 1} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MoveButton({ id, direction, disabled }: { id: string; direction: "up" | "down"; disabled: boolean }) {
  return (
    <form action={movePackageAction} className="flex flex-1">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <button
        type="submit"
        disabled={disabled}
        aria-label={direction === "up" ? "Subir" : "Bajar"}
        className="min-h-11 min-w-12 flex-1 text-lg disabled:opacity-25"
      >
        {direction === "up" ? "↑" : "↓"}
      </button>
    </form>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}
