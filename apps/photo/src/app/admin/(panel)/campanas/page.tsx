import { type CampaignRow, DatabaseNotConfiguredError, getDb, listCampaigns } from "@oscarolg/db";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/server";
import { toggleCampaign } from "./actions";

export const metadata: Metadata = { title: "Campañas" };

export default async function CampaignsPage() {
  await requireAdmin();
  let campaigns: CampaignRow[];
  try {
    campaigns = await listCampaigns(getDb());
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Campañas</h1>
      <p className="mb-4 text-sm text-neutral-600">
        Apagada: su página muestra “Esta promoción ya terminó” con botón de WhatsApp (los anuncios viejos siguen
        funcionando) y deja de aparecer en el inicio. Los cambios se ven en el sitio en menos de un minuto.
      </p>
      {campaigns.length === 0 ? (
        <p className="text-neutral-600">No hay campañas en la base de datos todavía.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {campaigns.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-lg bg-white p-4">
              <div className="min-w-0">
                <p className="font-medium">
                  {c.copy.es.title}{" "}
                  <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${c.active ? "bg-green-100 text-green-900" : "bg-neutral-200 text-neutral-700"}`}>
                    {c.active ? "Encendida" : "Apagada"}
                  </span>
                </p>
                <a href={`/landing/${c.slug}`} target="_blank" rel="noreferrer" className="text-sm text-neutral-600 underline">
                  /landing/{c.slug}
                </a>
              </div>
              <form action={toggleCampaign}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="active" value={String(!c.active)} />
                <button
                  type="submit"
                  aria-label={`${c.active ? "Apagar" : "Encender"} ${c.slug}`}
                  className={`min-h-12 min-w-28 rounded-lg px-4 font-medium ${c.active ? "bg-neutral-200 text-neutral-800" : "bg-ink text-paper"}`}
                >
                  {c.active ? "Apagar" : "Encender"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
