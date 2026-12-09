"use server";
import { LEAD_STATUSES, type LeadStatus, deleteLead, getDb, updateLead } from "@oscarolg/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";

const isStatus = (v: unknown): v is LeadStatus => typeof v === "string" && (LEAD_STATUSES as readonly string[]).includes(v);
const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export async function setLeadStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const status = formData.get("status");
  if (!isUuid(id) || !isStatus(status)) return;
  await updateLead(getDb(), id, { status });
  revalidatePath("/admin/leads");
}

export async function saveLeadNotes(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  const notes = formData.get("notes");
  if (!isUuid(id) || typeof notes !== "string") return;
  await updateLead(getDb(), id, { notes: notes.trim().slice(0, 5000) || null });
  revalidatePath(`/admin/leads/${id}`);
}

/** Deletes a lead for good: test entries, or a couple exercising their right to deletion (LFPDPPP). */
export async function deleteLeadAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = formData.get("id");
  if (!isUuid(id)) return;
  await deleteLead(getDb(), id);
  revalidatePath("/admin/leads");
  redirect("/admin/leads");
}
