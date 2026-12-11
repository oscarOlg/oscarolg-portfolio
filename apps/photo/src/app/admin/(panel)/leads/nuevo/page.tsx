import { LEAD_STATUSES, MANUAL_LEAD_SOURCES } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { SOURCE_LABELS } from "@/lib/admin/results";
import { requireAdmin } from "@/lib/auth/server";
import { STATUS_LABELS } from "../status";
import { ManualLeadForm } from "./manual-lead-form";

export const metadata: Metadata = { title: "Agregar lead" };

export default async function NewLeadPage() {
  await requireAdmin();
  return (
    <>
      <Link href="/admin/leads" className="inline-flex min-h-10 items-center text-sm text-neutral-600">
        ← Leads
      </Link>
      <h1 className="mb-1 text-2xl font-semibold">Agregar lead</h1>
      <p className="mb-4 text-sm text-neutral-600">
        Para parejas que te escribieron por WhatsApp, Instagram, Facebook o por recomendación. Se guarda solo de dónde
        llegaron y un código (anótalo en su chat); cuentan en Resultados por origen, sin inversión en anuncios.
      </p>
      <ManualLeadForm
        sources={MANUAL_LEAD_SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] ?? s }))}
        statuses={LEAD_STATUSES.filter((s) => s !== "no_seleccionado").map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
      />
    </>
  );
}
