import { and, asc, count, desc, eq, gte, inArray, lt, type SQL } from "drizzle-orm";
import type { Db } from "./client";
import {
  LEAD_STATUSES,
  type Lead,
  type LeadStatus,
  type LeadStatusChange,
  type LostReason,
  type ManualLeadSource,
  type NewLead,
  leadStatusChanges,
  leads,
  rateLimitHits,
} from "./schema";

/**
 * Saves a lead and returns its id. Saving the same `eventId` twice (double tap, retry) returns
 * the first lead's id instead of creating a duplicate.
 */
export async function insertLead(db: Db, values: NewLead): Promise<string> {
  const [inserted] = await db
    .insert(leads)
    .values(values)
    .onConflictDoNothing({ target: leads.eventId })
    .returning({ id: leads.id, status: leads.status, createdAt: leads.createdAt });
  if (inserted) {
    // First history entry. No transaction on the HTTP driver: if this fails, /admin/resultados
    // still counts the lead from its current status.
    await db.insert(leadStatusChanges).values({ leadId: inserted.id, status: inserted.status, changedAt: inserted.createdAt });
    return inserted.id;
  }

  const [existing] = await db
    .select({ id: leads.id })
    .from(leads)
    .where(eq(leads.eventId, values.eventId))
    .limit(1);
  if (!existing) throw new Error("Lead insert conflicted but no existing row was found");
  return existing.id;
}

/** How many leads this (hashed) IP sent since `since`. Used to slow down spam. */
export async function countLeadsFromIpSince(db: Db, ipHash: string, since: Date): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(leads)
    .where(and(eq(leads.ipHash, ipHash), gte(leads.createdAt, since)));
  return row?.n ?? 0;
}

export type LeadFilter = { status?: LeadStatus; campaignId?: string; source?: string };

function leadWhere(filter: LeadFilter): SQL | undefined {
  const where: SQL[] = [];
  if (filter.status) where.push(eq(leads.status, filter.status));
  if (filter.campaignId) where.push(eq(leads.campaignId, filter.campaignId));
  if (filter.source) where.push(eq(leads.source, filter.source));
  return where.length ? and(...where) : undefined;
}

export async function listLeads(db: Db, filter: LeadFilter = {}, limit = 100): Promise<Lead[]> {
  return db
    .select()
    .from(leads)
    .where(leadWhere(filter))
    .orderBy(desc(leads.createdAt))
    .limit(limit);
}

export async function getLead(db: Db, id: string): Promise<Lead | null> {
  const [row] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  return row ?? null;
}

/** Funnel numbers for /admin: how many leads are in each status. */
export async function countLeadsByStatus(db: Db, filter: Omit<LeadFilter, "status"> = {}): Promise<Record<LeadStatus, number>> {
  const rows = await db
    .select({ status: leads.status, n: count() })
    .from(leads)
    .where(leadWhere(filter))
    .groupBy(leads.status);
  const result = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0])) as Record<LeadStatus, number>;
  for (const r of rows) result[r.status] = r.n;
  return result;
}

export type LeadChanges = {
  status?: LeadStatus;
  notes?: string | null;
  replied?: boolean;
  lostReason?: LostReason | null;
  lostNote?: string | null;
  bookedPackageId?: string | null;
  bookedValueMxn?: number | null;
};

/** Updates a lead. A status change is also written to the history (`lead_status_changes`). */
export async function updateLead(db: Db, id: string, changes: LeadChanges): Promise<void> {
  const current = await getLead(db, id);
  if (!current) return;
  const statusChanged = changes.status !== undefined && changes.status !== current.status;
  const now = new Date();
  const set: Partial<NewLead> = {};
  for (const key of ["notes", "replied", "lostReason", "lostNote", "bookedPackageId", "bookedValueMxn"] as const) {
    if (changes[key] !== undefined) Object.assign(set, { [key]: changes[key] });
  }
  if (statusChanged) Object.assign(set, { status: changes.status, statusChangedAt: now });
  if (Object.keys(set).length === 0) return;
  await db.update(leads).set(set).where(eq(leads.id, id));
  if (statusChanged && changes.status) {
    await db.insert(leadStatusChanges).values({ leadId: id, status: changes.status, changedAt: now });
  }
}

/** A lead's status history, oldest first. */
export async function getLeadHistory(db: Db, id: string): Promise<LeadStatusChange[]> {
  return db.select().from(leadStatusChanges).where(eq(leadStatusChanges.leadId, id)).orderBy(asc(leadStatusChanges.changedAt));
}

export type ManualLead = {
  source: ManualLeadSource;
  name: string;
  partnerName?: string | null;
  phone?: string | null;
  phoneRaw?: string | null;
  weddingDate?: string | null;
  weddingDatePrecision?: "day" | "month" | null;
  venue?: string | null;
  message?: string | null;
  notes?: string | null;
  status?: LeadStatus;
};

/** A lead Oscar adds by hand (someone who wrote on Instagram, a referral…). No campaign, no tracking. */
export async function createManualLead(db: Db, lead: ManualLead): Promise<string> {
  const { status = "nuevo", ...rest } = lead;
  const id = await insertLead(db, { ...rest, locale: "es", eventId: crypto.randomUUID() });
  if (status !== "nuevo") await updateLead(db, id, { status });
  return id;
}

/** What /admin/resultados needs per lead: the lead plus every status it ever had. */
export type LeadForResults = Pick<
  Lead,
  "id" | "campaignId" | "source" | "status" | "replied" | "lostReason" | "bookedValueMxn" | "answers" | "createdAt"
> & { statuses: LeadStatus[] };

/** Leads created in [from, to) with their status history. Both bounds optional. */
export async function listLeadsForResults(db: Db, range: { from?: Date; to?: Date } = {}): Promise<LeadForResults[]> {
  const where: SQL[] = [];
  if (range.from) where.push(gte(leads.createdAt, range.from));
  if (range.to) where.push(lt(leads.createdAt, range.to));
  const rows = await db
    .select({
      id: leads.id,
      campaignId: leads.campaignId,
      source: leads.source,
      status: leads.status,
      replied: leads.replied,
      lostReason: leads.lostReason,
      bookedValueMxn: leads.bookedValueMxn,
      answers: leads.answers,
      createdAt: leads.createdAt,
    })
    .from(leads)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(leads.createdAt));
  if (rows.length === 0) return [];

  const history = new Map<string, LeadStatus[]>();
  // Chunked so a long date range doesn't build one huge IN (...) list.
  for (let i = 0; i < rows.length; i += 500) {
    const ids = rows.slice(i, i + 500).map((r) => r.id);
    const changes = await db
      .select({ leadId: leadStatusChanges.leadId, status: leadStatusChanges.status })
      .from(leadStatusChanges)
      .where(inArray(leadStatusChanges.leadId, ids));
    for (const c of changes) {
      const list = history.get(c.leadId) ?? [];
      list.push(c.status);
      history.set(c.leadId, list);
    }
  }
  return rows.map((r) => ({ ...r, statuses: [...new Set([...(history.get(r.id) ?? []), r.status])] }));
}

// ---------------------------------------------------------------------------------------------
// Generic rate limit log (admin login attempts, etc.)
// ---------------------------------------------------------------------------------------------

export async function recordRateLimitHit(db: Db, key: string): Promise<void> {
  await db.insert(rateLimitHits).values({ key });
}

export async function countRateLimitHitsSince(db: Db, key: string, since: Date): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(rateLimitHits)
    .where(and(eq(rateLimitHits.key, key), gte(rateLimitHits.createdAt, since)));
  return row?.n ?? 0;
}

/** Permanently deletes a lead (test entries, or a couple asking to delete their data). */
export async function deleteLead(db: Db, id: string): Promise<boolean> {
  const rows = await db.delete(leads).where(eq(leads.id, id)).returning({ id: leads.id });
  return rows.length > 0;
}
