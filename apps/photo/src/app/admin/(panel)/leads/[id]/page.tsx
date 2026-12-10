import { LEAD_STATUSES, LOST_REASONS, getCampaignById, getDb, getLead, getLeadHistory, listPackages } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { LOST_REASON_LABELS, SOURCE_LABELS } from "@/lib/admin/results";
import { formatWeddingDate } from "@/lib/leads/whatsapp";
import { saveLeadNotes, setLeadStatus } from "../actions";
import { STATUS_LABELS, StatusBadge, formatDateTime } from "../status";
import { DeleteLeadButton } from "./delete-lead-button";
import { FollowUpForm } from "./follow-up-form";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = getDb();
  const lead = await getLead(db, id);
  if (!lead) notFound();
  const [campaign, history, packages] = await Promise.all([
    lead.campaignId ? getCampaignById(db, lead.campaignId) : null,
    getLeadHistory(db, lead.id),
    listPackages(db, "wedding"),
  ]);
  // Show the question as asked ("¿Ya tienen fotógrafo?"), not the field id.
  const questionLabel = (fieldId: string) => campaign?.fields.find((f) => f.id === fieldId)?.label.es ?? fieldId;

  const phoneDigits = lead.phone?.replace(/\D/g, "");
  const weddingDate = lead.weddingDate
    ? formatWeddingDate(lead.weddingDatePrecision === "month" ? lead.weddingDate.slice(0, 7) : lead.weddingDate, "es")
    : null;
  const utm = [lead.utmSource, lead.utmMedium, lead.utmCampaign, lead.utmContent].filter(Boolean).join(" / ");

  return (
    <article className="flex flex-col gap-6">
      <div>
        <Link href="/admin/leads" className="inline-flex min-h-10 items-center text-sm text-neutral-600">
          ← Leads
        </Link>
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-semibold">
            {lead.name}
            {lead.partnerName && ` & ${lead.partnerName}`}
          </h1>
          <StatusBadge status={lead.status} />
        </div>
        <p className="text-sm text-neutral-600">
          {formatDateTime(lead.createdAt)} · {SOURCE_LABELS[lead.source] ?? lead.source}
          {lead.campaignId && ` · ${lead.locale.toUpperCase()}`}
        </p>
      </div>

      {(phoneDigits || lead.phoneRaw) && (
        <div className="flex flex-wrap gap-2">
          {phoneDigits ? (
            <>
              <a href={`https://wa.me/${phoneDigits}`} className="flex min-h-12 items-center rounded-lg bg-green-700 px-4 font-medium text-white">
                WhatsApp
              </a>
              <a href={`tel:${lead.phone}`} className="flex min-h-12 items-center rounded-lg bg-white px-4 font-medium">
                Llamar {lead.phone}
              </a>
            </>
          ) : (
            <p className="text-sm">Teléfono (sin país): {lead.phoneRaw}</p>
          )}
        </div>
      )}

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-white p-4 text-sm">
        {weddingDate && <Row label="Boda">{weddingDate}</Row>}
        {lead.venue && <Row label="Lugar">{lead.venue}</Row>}
        {Object.entries(lead.answers).map(([k, v]) => (
          <Row key={k} label={questionLabel(k)}>
            {v}
          </Row>
        ))}
        {utm && <Row label="Anuncio">{utm}</Row>}
      </dl>

      {lead.message && (
        <section>
          <h2 className="mb-2 font-semibold">Su historia</h2>
          <p className="whitespace-pre-wrap rounded-lg bg-white p-4">{lead.message}</p>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Estado</h2>
        <div className="flex flex-wrap gap-2">
          {LEAD_STATUSES.map((s) => (
            <form key={s} action={setLeadStatus}>
              <input type="hidden" name="id" value={lead.id} />
              <input type="hidden" name="status" value={s} />
              <button
                type="submit"
                disabled={s === lead.status}
                className="min-h-12 rounded-lg bg-white px-4 text-sm font-medium disabled:bg-ink disabled:text-paper"
              >
                {STATUS_LABELS[s]}
              </button>
            </form>
          ))}
        </div>
        {history.length > 0 && (
          <ol className="mt-3 flex flex-col gap-1 text-sm text-neutral-700">
            {history.map((h) => (
              <li key={h.id}>
                {formatDateTime(h.changedAt)} · {STATUS_LABELS[h.status]}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Seguimiento</h2>
        <FollowUpForm
          key={new Date(lead.updatedAt).getTime()}
          id={lead.id}
          replied={lead.replied}
          showLost={lead.status === "perdido" || lead.lostReason !== null}
          showBooked={lead.status === "apartado" || lead.bookedPackageId !== null || lead.bookedValueMxn !== null}
          lostReason={lead.lostReason}
          lostNote={lead.lostNote}
          bookedPackageId={lead.bookedPackageId}
          bookedValueMxn={lead.bookedValueMxn}
          lostReasons={LOST_REASONS.map((r) => ({ value: r, label: LOST_REASON_LABELS[r] }))}
          packages={packages.filter((p) => p.kind === "collection").map((p) => ({ id: p.id, name: p.nameEs, priceMxn: p.priceMxn }))}
        />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Notas (privadas)</h2>
        <form action={saveLeadNotes} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={lead.id} />
          <textarea
            name="notes"
            defaultValue={lead.notes ?? ""}
            rows={4}
            className="rounded-lg border border-neutral-300 bg-white p-3 text-base"
          />
          <button type="submit" className="min-h-12 self-start rounded-lg bg-ink px-4 font-medium text-paper">
            Guardar notas
          </button>
        </form>
      </section>
      <DeleteLeadButton id={lead.id} />
    </article>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-neutral-600">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}
