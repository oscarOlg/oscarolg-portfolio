import { LEAD_STATUSES, LOST_REASONS, getCampaignById, getDb, getLead, getLeadHistory, listPackages } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LOST_REASON_LABELS, SOURCE_LABELS } from "@/lib/admin/results";
import { requireAdmin } from "@/lib/auth/server";
import { setLeadStatus, undoStatusAction } from "../actions";
import { STATUS_LABELS, StatusBadge, formatDateTime } from "../status";
import { DeleteLeadButton } from "./delete-lead-button";
import { FollowUpForm } from "./follow-up-form";

export const metadata: Metadata = { title: "Lead" };

// A lead is anonymous (ADR 0011): its code, where it came from, its multiple-choice answers and its
// progress. Names and the conversation are in WhatsApp, found by the code at the end of the message.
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
  const utm = [lead.utmSource, lead.utmMedium, lead.utmCampaign, lead.utmContent].filter(Boolean).join(" / ");

  return (
    <article className="flex flex-col gap-6">
      <div>
        <Link href="/admin/leads" className="inline-flex min-h-10 items-center text-sm text-neutral-600">
          ← Leads
        </Link>
        <div className="flex items-start justify-between gap-3">
          <h1 className="font-mono text-3xl font-semibold tracking-wider">#{lead.code}</h1>
          <StatusBadge status={lead.status} />
        </div>
        <p className="text-sm text-neutral-600">
          {formatDateTime(lead.createdAt)} · {SOURCE_LABELS[lead.source] ?? lead.source}
          {lead.campaignId && ` · ${lead.locale.toUpperCase()}`}
        </p>
        <p className="mt-1 text-sm text-neutral-600">Busca “#{lead.code}” en WhatsApp para ver su conversación.</p>
      </div>

      {(Object.keys(lead.answers).length > 0 || utm) && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-white p-4 text-sm">
          {Object.entries(lead.answers).map(([k, v]) => (
            <Row key={k} label={questionLabel(k)}>
              {v}
            </Row>
          ))}
          {utm && <Row label="Anuncio">{utm}</Row>}
        </dl>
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
        {history.length > 1 && (
          <form action={undoStatusAction} className="mt-2">
            <input type="hidden" name="id" value={lead.id} />
            <button type="submit" className="min-h-11 text-sm text-neutral-700 underline underline-offset-2">
              Deshacer último cambio
            </button>
            <p className="text-xs text-neutral-600">Si ya se avisó a Meta (llamada o apartado), ese aviso no se borra.</p>
          </form>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Seguimiento</h2>
        <FollowUpForm
          id={lead.id}
          version={new Date(lead.updatedAt).getTime()}
          replied={lead.replied}
          showLost={lead.status === "perdido" || lead.lostReason !== null}
          showBooked={lead.status === "apartado" || lead.bookedPackageId !== null || lead.bookedValueMxn !== null}
          lostReason={lead.lostReason}
          bookedPackageId={lead.bookedPackageId}
          bookedValueMxn={lead.bookedValueMxn}
          lostReasons={LOST_REASONS.map((r) => ({ value: r, label: LOST_REASON_LABELS[r] }))}
          packages={packages.filter((p) => p.kind === "collection").map((p) => ({ id: p.id, name: p.nameEs, priceMxn: p.priceMxn }))}
        />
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
