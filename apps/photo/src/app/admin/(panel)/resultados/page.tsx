import { DatabaseNotConfiguredError, getDb } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { LOST_REASON_LABELS, type ResultsRow } from "@/lib/admin/results";
import { requireAdmin } from "@/lib/auth/server";
import { saveAdSpend } from "./actions";
import { type ResultsData, loadResults } from "./data";

export const metadata: Metadata = { title: "Resultados" };

type SearchParams = Promise<{ desde?: string; hasta?: string }>;

const isDay = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
const mxn = (n: number) => `$${n.toLocaleString("es-MX")}`;
const pct = (r: number | null) => (r === null ? "—" : `${Math.round(r * 100)}%`);

/** Same day N months earlier (YYYY-MM-DD), clamped to the month's last day: May 31 → Feb 28/29. */
function monthsBefore(isoDay: string, months: number): string {
  const [y, m, d] = isoDay.split("-").map(Number) as [number, number, number];
  const target = new Date(Date.UTC(y, m - 1 - months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Today in Ciudad Juárez as YYYY-MM-DD (en-CA formats dates that way). */
function juarezToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Ciudad_Juarez" }).format(new Date());
}

export default async function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const desde = isDay(params.desde);
  const hasta = isDay(params.hasta);

  let data: ResultsData;
  try {
    data = await loadResults(getDb(), desde, hasta);
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  const today = juarezToday();
  const monthStart = `${today.slice(0, 8)}01`;
  const threeMonthsAgo = monthsBefore(today, 3);
  const query = new URLSearchParams({ ...(desde ? { desde } : {}), ...(hasta ? { hasta } : {}) }).toString();

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold">Resultados</h1>
      <p className="mb-4 text-sm text-neutral-600">
        Cada número cuenta a quienes llegaron a ese paso o más lejos. Las fechas son de cuando se registraron.
      </p>

      <form className="mb-3 flex flex-wrap items-end gap-2 rounded-lg bg-white p-3">
        <label className="flex flex-col gap-1 text-sm">
          Desde
          <input type="date" name="desde" defaultValue={desde} className="min-h-12 rounded-lg border border-neutral-300 px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Hasta
          <input type="date" name="hasta" defaultValue={hasta} className="min-h-12 rounded-lg border border-neutral-300 px-3 text-base" />
        </label>
        <button type="submit" className="min-h-12 rounded-lg bg-ink px-4 font-medium text-paper">
          Ver
        </button>
      </form>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <RangeLink href="/admin/resultados" active={!desde && !hasta}>
          Todo
        </RangeLink>
        <RangeLink href={`/admin/resultados?desde=${monthStart}`} active={desde === monthStart && !hasta}>
          Este mes
        </RangeLink>
        <RangeLink href={`/admin/resultados?desde=${threeMonthsAgo}`} active={desde === threeMonthsAgo && !hasta}>
          Últimos 3 meses
        </RangeLink>
        <a href={`/admin/resultados/csv${query ? `?${query}` : ""}`} className="ml-auto flex min-h-10 items-center rounded-full bg-white px-4">
          Descargar CSV
        </a>
      </div>

      <ul className="flex flex-col gap-4">
        {data.rows.map((row) => (
          <li key={row.key}>
            <ResultCard row={row} campaignId={data.campaignIds[row.key]} questionLabels={data.questionLabels} />
          </li>
        ))}
      </ul>
    </>
  );
}

function RangeLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={`flex min-h-10 items-center rounded-full px-4 ${active ? "bg-ink text-paper" : "bg-white"}`}>
      {children}
    </Link>
  );
}

function ResultCard({ row, campaignId, questionLabels }: { row: ResultsRow; campaignId?: string; questionLabels: Record<string, string> }) {
  const steps: [string, number][] = [
    ["Registros", row.entries],
    ["Felicitados", row.winners],
    ["Respondieron", row.replied],
    ["Llamadas", row.calls],
    ["Sesiones hechas", row.sessions],
    ["Apartaron", row.booked],
  ];
  return (
    <article className={`rounded-lg p-4 ${row.kind === "total" ? "bg-ink text-paper" : "bg-white"}`}>
      <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{row.label}</h2>
        {row.kind === "source" && <span className="text-xs text-neutral-600">Sin inversión en anuncios</span>}
      </header>

      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {steps.map(([label, value]) => (
          <div key={label} className={`flex flex-col rounded-md p-2 ${row.kind === "total" ? "bg-white/10" : "bg-neutral-50"}`}>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
            <dt className="text-xs">{label}</dt>
          </div>
        ))}
      </dl>

      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <Stat label="Apartaron / registros">{pct(row.bookedRate)}</Stat>
        {row.kind !== "source" && (
          <>
            <Stat label="Costo por registro">{row.costPerEntryMxn === null ? "—" : mxn(row.costPerEntryMxn)}</Stat>
            <Stat label="Costo por apartado">{row.costPerBookingMxn === null ? "—" : mxn(row.costPerBookingMxn)}</Stat>
          </>
        )}
        <Stat label="Valor apartado">{mxn(row.bookedValueMxn)}</Stat>
        {row.wantsOscarYesRate !== null && <Stat label="Quieren que Oscar fotografíe su boda">{pct(row.wantsOscarYesRate)}</Stat>}
        <Stat label="Perdidos">
          {row.lost}
          {row.topLostReason && ` · sobre todo: ${LOST_REASON_LABELS[row.topLostReason].toLowerCase()}`}
        </Stat>
      </dl>

      {Object.keys(row.answers).length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium">Respuestas del formulario</summary>
          <div className="flex flex-col gap-3 pt-1">
            {Object.entries(row.answers).map(([field, options]) => (
              <div key={field}>
                <p className="opacity-80">{questionLabels[field] ?? field}</p>
                <ul>
                  {Object.entries(options)
                    .sort((a, b) => b[1].entries - a[1].entries)
                    .map(([option, c]) => (
                      <li key={option} className="flex justify-between gap-3 tabular-nums">
                        <span>{option}</span>
                        <span>
                          {c.entries}
                          {c.booked > 0 && ` · ${c.booked} apartaron`}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      )}

      {row.kind === "campaign" && campaignId && (
        // Keyed by the saved value so the box shows the new number after saving (React resets forms).
        <form key={row.adSpendMxn ?? "none"} action={saveAdSpend} className="mt-3 flex flex-wrap items-end gap-2 border-t border-neutral-200 pt-3">
          <input type="hidden" name="campaignId" value={campaignId} />
          <label className="flex flex-col gap-1 text-sm">
            Inversión en anuncios (MXN, de Ads Manager)
            <input
              name="adSpendMxn"
              inputMode="numeric"
              placeholder="0"
              defaultValue={row.adSpendMxn ?? ""}
              className="min-h-12 w-40 rounded-lg border border-neutral-300 px-3 text-base"
            />
          </label>
          <button type="submit" className="min-h-12 rounded-lg bg-neutral-100 px-4 font-medium">
            Guardar
          </button>
        </form>
      )}
      {row.kind === "total" && row.adSpendMxn !== null && (
        <p className="mt-3 text-xs opacity-80">Inversión total {mxn(row.adSpendMxn)}. Los costos solo cuentan los registros de campañas.</p>
      )}
    </article>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="opacity-80">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </>
  );
}
