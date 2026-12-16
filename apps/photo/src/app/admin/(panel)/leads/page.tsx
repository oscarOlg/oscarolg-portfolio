import {
  type CampaignRow,
  DatabaseNotConfiguredError,
  LEAD_STATUSES,
  MANUAL_LEAD_SOURCES,
  type Lead,
  type LeadStatus,
  countLeadsByStatus,
  getDb,
  listCampaigns,
  listLeads,
} from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { SOURCE_LABELS } from "@/lib/admin/results";
import { requireAdmin } from "@/lib/auth/server";
import { CodeSearch } from "./code-search";
import { STATUS_LABELS, StatusBadge, formatDateTime } from "./status";

export const metadata: Metadata = { title: "Leads" };

type SearchParams = Promise<{ status?: string; campaign?: string; source?: string }>;
type Query = { status?: string; campaign?: string; source?: string };

// Leads without a campaign: the contact form and the ones Oscar adds by hand.
const OTHER_SOURCES = ["contact", ...MANUAL_LEAD_SOURCES] as const;

export default async function LeadsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const status = LEAD_STATUSES.find((s) => s === params.status);
  // A campaign and a source are alternatives: picking one clears the other.
  const source = OTHER_SOURCES.find((s) => s === params.source);
  const campaignId = source ? undefined : params.campaign || undefined;

  let leads: Lead[];
  let counts: Record<LeadStatus, number>;
  let campaigns: CampaignRow[];
  try {
    const db = getDb();
    [leads, counts, campaigns] = await Promise.all([
      listLeads(db, { status, campaignId, source }),
      countLeadsByStatus(db, { campaignId, source }),
      listCampaigns(db),
    ]);
  } catch (error) {
    if (error instanceof DatabaseNotConfiguredError) {
      return <p className="rounded-lg bg-amber-50 p-4">Falta conectar la base de datos (DATABASE_URL).</p>;
    }
    throw error;
  }

  const href = (next: Query) => {
    const q = new URLSearchParams();
    const s = "status" in next ? next.status : status;
    const switchesGroup = "campaign" in next || "source" in next;
    const c = switchesGroup ? next.campaign : campaignId;
    const src = switchesGroup ? next.source : source;
    if (s) q.set("status", s);
    if (c) q.set("campaign", c);
    if (src) q.set("source", src);
    const qs = q.toString();
    return qs ? `/admin/leads?${qs}` : "/admin/leads";
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Leads</h1>
        <Link href="/admin/leads/nuevo" className="flex min-h-12 items-center rounded-lg bg-ink px-4 font-medium text-paper">
          + Agregar lead
        </Link>
      </div>

      <p className="mb-3 text-sm text-neutral-600">
        Los datos de cada pareja están solo en WhatsApp. Aquí se guarda el código que viene al final de su mensaje
        (“Código: #K7M2”) para llevar el seguimiento y los resultados.
      </p>
      <CodeSearch />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <FilterChip href={href({ campaign: undefined, source: undefined })} active={!campaignId && !source}>
          Todos
        </FilterChip>
        {campaigns.map((c) => (
          <FilterChip key={c.id} href={href({ campaign: c.id })} active={campaignId === c.id}>
            {c.slug}
          </FilterChip>
        ))}
        {OTHER_SOURCES.map((s) => (
          <FilterChip key={s} href={href({ source: s })} active={source === s}>
            {SOURCE_LABELS[s]}
          </FilterChip>
        ))}
      </div>

      {/* The funnel: tap a step to see only those leads. */}
      <div className="mb-6 grid grid-cols-2 gap-2 min-[400px]:grid-cols-3 sm:grid-cols-5">
        <FunnelStep href={href({ status: undefined })} active={!status} label="Todos" count={Object.values(counts).reduce((a, b) => a + b, 0)} />
        {LEAD_STATUSES.map((s) => (
          <FunnelStep key={s} href={href({ status: s })} active={status === s} label={STATUS_LABELS[s]} count={counts[s]} />
        ))}
      </div>

      {leads.length === 0 ? (
        <p className="text-neutral-600">No hay leads aquí todavía.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {leads.map((lead) => (
            <li key={lead.id}>
              <Link href={`/admin/leads/${lead.id}`} className="block rounded-lg bg-white p-4 shadow-sm active:bg-neutral-50">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-mono text-lg font-semibold tracking-wider">#{lead.code}</span>
                  <StatusBadge status={lead.status} />
                </div>
                <div className="mt-1 text-sm text-neutral-600">
                  {formatDateTime(lead.createdAt)} · {SOURCE_LABELS[lead.source] ?? lead.source}
                </div>
                {Object.keys(lead.answers).length > 0 && (
                  <p className="mt-1 line-clamp-2 text-sm">{Object.values(lead.answers).join(" · ")}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm ${active ? "bg-ink text-paper" : "bg-white"}`}
    >
      {children}
    </Link>
  );
}

function FunnelStep({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      className={`flex flex-col rounded-lg p-3 ${active ? "bg-ink text-paper" : "bg-white"}`}
      aria-current={active ? "page" : undefined}
    >
      <span className="text-2xl font-semibold tabular-nums">{count}</span>
      <span className="text-xs">{label}</span>
    </Link>
  );
}
