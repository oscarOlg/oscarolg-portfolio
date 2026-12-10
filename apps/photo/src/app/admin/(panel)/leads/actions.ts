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
  updateLead,
} from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { parsePrice } from "@/lib/admin/package-form";
import { normalizePhone } from "@/lib/leads/phone";
import { parseWeddingDate } from "@/lib/leads/schema";

const isStatus = (v: unknown): v is LeadStatus => typeof v === "string" && (LEAD_STATUSES as readonly string[]).includes(v);
const isLostReason = (v: unknown): v is LostReason => typeof v === "string" && (LOST_REASONS as readonly string[]).includes(v);
const isSource = (v: unknown): v is ManualLeadSource => typeof v === "string" && (MANUAL_LEAD_SOURCES as readonly string[]).includes(v);
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const text = (fd: FormData, key: string, max: number) => {
  const v = fd.get(key);
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
};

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
}

export async function saveLeadNotes(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const notes = formData.get("notes");
  if (!isUuid(id) || typeof notes !== "string") return;
  await updateLead(getDb(), id, { notes: notes.trim().slice(0, 5000) || null });
  revalidatePath(`/admin/leads/${id}`);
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
  await updateLead(getDb(), id, {
    replied: formData.get("replied") === "on",
    lostReason: isLostReason(reason) ? reason : null,
    lostNote: text(formData, "lostNote", 1000),
    bookedPackageId: isUuid(packageId) ? packageId : null,
    bookedValueMxn: value,
  });
  refresh(id);
  return { ok: true };
}

export type ManualLeadState = { error?: string; values?: Record<string, string> };

/** A lead Oscar adds by hand: someone who wrote on Instagram, a referral… */
export async function createManualLeadAction(_prev: ManualLeadState, formData: FormData): Promise<ManualLeadState> {
  await requireAdmin();
  const values = Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const source = formData.get("source");
  const status = formData.get("status");
  const name = text(formData, "name", 120);
  if (!isSource(source)) return { error: "Elige de dónde llegó.", values };
  if (!name) return { error: "Escribe al menos un nombre.", values };
  const phoneRaw = text(formData, "phone", 40);
  const weddingDate = text(formData, "weddingDate", 10);
  const parsedDate = weddingDate ? parseWeddingDate(weddingDate) : null;
  if (weddingDate && !parsedDate) return { error: "La fecha de la boda no es válida.", values };

  const id = await createManualLead(getDb(), {
    source,
    name,
    partnerName: text(formData, "partnerName", 120),
    phoneRaw,
    phone: phoneRaw ? normalizePhone(phoneRaw) : null,
    weddingDate: parsedDate?.date ?? null,
    weddingDatePrecision: parsedDate?.precision ?? null,
    venue: text(formData, "venue", 200),
    notes: text(formData, "notes", 5000),
    status: isStatus(status) ? status : "nuevo",
  });
  refresh(id);
  redirect(`/admin/leads/${id}`);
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
