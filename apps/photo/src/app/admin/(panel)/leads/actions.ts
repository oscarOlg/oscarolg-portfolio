"use server";
import {
  LEAD_STATUSES,
  LOST_REASONS,
  type LeadStatus,
  type LostReason,
  MANUAL_LEAD_SOURCES,
  type ManualLeadSource,
  createManualLead,
  deleteLead,
  getDb,
  getLeadByCode,
  parseLeadCode,
  undoLastStatusChange,
  updateLead,
} from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { parsePrice } from "@/lib/admin/package-form";
import { syncFunnelEvents } from "@/lib/server/funnel-events";

const isStatus = (v: unknown): v is LeadStatus => typeof v === "string" && (LEAD_STATUSES as readonly string[]).includes(v);
const isLostReason = (v: unknown): v is LostReason => typeof v === "string" && (LOST_REASONS as readonly string[]).includes(v);
const isSource = (v: unknown): v is ManualLeadSource => typeof v === "string" && (MANUAL_LEAD_SOURCES as readonly string[]).includes(v);
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

function refresh(id: string) {
  revalidatePath("/admin/leads");
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin/resultados");
}

export async function setLeadStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const status = formData.get("status");
  if (!isUuid(id) || !isStatus(status)) return;
  await updateLead(getDb(), id, { status });
  refresh(id);
  // Tell Meta about a booked session / booking, once (ADR 0011). After the response: never slows the tap.
  after(() => syncFunnelEvents(id));
}

/** "Deshacer último cambio": a wrong tap on a status button shouldn't count in Resultados forever. */
export async function undoStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return;
  await undoLastStatusChange(getDb(), id);
  refresh(id);
}

export type FollowUpState = { ok?: boolean; error?: string };

/** "Respondió", why it was lost, or which package they booked and for how much. */
export async function saveLeadFollowUp(_prev: FollowUpState, formData: FormData): Promise<FollowUpState> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return { error: "Lead no válido." };
  const reason = formData.get("lostReason");
  const packageId = formData.get("bookedPackageId");
  const value = parsePrice(String(formData.get("bookedValueMxn") ?? ""));
  if (value === "invalid") return { error: "El monto debe ser un número en pesos, sin centavos (ej. 10000)." };
  try {
    await updateLead(getDb(), id, {
      replied: formData.get("replied") === "on",
      lostReason: isLostReason(reason) ? reason : null,
      bookedPackageId: isUuid(packageId) ? packageId : null,
      bookedValueMxn: value,
    });
  } catch (error) {
    // E.g. the selected package was deleted in another tab (foreign key).
    console.error("[leads] follow-up save failed", { id, name: (error as Error)?.name });
    return { error: "No se pudo guardar. Recarga la página y vuelve a intentar." };
  }
  refresh(id);
  after(() => syncFunnelEvents(id)); // the booked value may complete a Purchase event
  return { ok: true };
}

export type ManualLeadState = { error?: string };

/** A lead Oscar adds by hand (Instagram, a referral…): where it came from + status. Gets a code too. */
export async function createManualLeadAction(_prev: ManualLeadState, formData: FormData): Promise<ManualLeadState> {
  await requireAdmin();
  const source = formData.get("source");
  const status = formData.get("status");
  if (!isSource(source)) return { error: "Elige de dónde llegó." };
  const { id } = await createManualLead(getDb(), { source, status: isStatus(status) ? status : "nuevo" });
  refresh(id);
  redirect(`/admin/leads/${id}`);
}

/** "Buscar código": Oscar types the #K7M2 from the WhatsApp message and lands on that lead. */
export async function findLeadByCode(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  await requireAdmin();
  const code = parseLeadCode(String(formData.get("code") ?? ""));
  if (!code) return { error: "Escribe el código, por ejemplo K7M2." };
  const lead = await getLeadByCode(getDb(), code);
  if (!lead) return { error: `No encontré el código #${code}.` };
  redirect(`/admin/leads/${lead.id}`);
}

/** Deletes a lead for good: test entries, or a couple exercising their right to deletion (LFPDPPP). */
export async function deleteLeadAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return;
  await deleteLead(getDb(), id);
  revalidatePath("/admin/leads");
  revalidatePath("/admin/resultados");
  redirect("/admin/leads");
}
