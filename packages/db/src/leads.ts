import { and, asc, count, desc, eq, gte, inArray, isNull, lt, type SQL } from "drizzle-orm";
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

// Lead codes: 4 characters, no look-alikes (0/O, 1/I/L), easy to read out of a WhatsApp message.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A random lead code like "K7M2" (31^4 ≈ 920k combinations; collisions are retried on insert). */
export function newLeadCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

/** Normalizes what Oscar types ("#k7m2 ", "K7M2") to the stored form, or null if it can't be a code. */
export function parseLeadCode(input: string): string | null {
  const code = input.trim().replace(/^#/, "").toUpperCase();
  return /^[0-9A-Z]{4,8}$/.test(code) ? code : null;
}

export type NewLeadInput = Omit<NewLead, "code">;

/**
 * Saves a lead with a fresh code and returns its id and code. Saving the same `eventId` twice
 * (double tap, retry) returns the first lead instead of creating a duplicate.
 */
export async function insertLead(db: Db, values: NewLeadInput): Promise<{ id: string; code: string }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const [inserted] = await db
      .insert(leads)
      .values({ ...values, code: newLeadCode() })
      .onConflictDoNothing()
      .returning({ id: leads.id, code: leads.code, status: leads.status, createdAt: leads.createdAt });
    if (inserted) {
      // First history entry. No transaction on the HTTP driver: if this fails, /admin/resultados
      // still counts the lead from its current status.
      await db.insert(leadStatusChanges).values({ leadId: inserted.id, status: inserted.status, changedAt: inserted.createdAt });
      return { id: inserted.id, code: inserted.code };
    }
    // Conflict: either the same eventId (a retry: return that lead) or, rarely, the code was taken.
    const [existing] = await db
      .select({ id: leads.id, code: leads.code })
      .from(leads)
      .where(eq(leads.eventId, values.eventId))
      .limit(1);
    if (existing) return existing;
  }
  throw new Error("Could not find a free lead code");
}

export async function getLeadByCode(db: Db, code: string): Promise<Lead | null> {
  const [row] = await db.select().from(leads).where(eq(leads.code, code)).limit(1);
  return row ?? null;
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
  replied?: boolean;
  lostReason?: LostReason | null;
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
  for (const key of ["replied", "lostReason", "bookedPackageId", "bookedValueMxn"] as const) {
    if (changes[key] !== undefined) Object.assign(set, { [key]: changes[key] });
  }
  if (statusChanged) Object.assign(set, { status: changes.status, statusChangedAt: now });
  if (Object.keys(set).length === 0) return;
  await db.update(leads).set(set).where(eq(leads.id, id));
  if (statusChanged && changes.status) {
    await db.insert(leadStatusChanges).values({ leadId: id, status: changes.status, changedAt: now });
  }
}

export type CapiFunnelEvent = "schedule" | "purchase";
const CAPI_COLUMN = { schedule: leads.capiScheduleSentAt, purchase: leads.capiPurchaseSentAt } as const;

/**
 * Marks a Conversions API event as sent for this lead, only if it wasn't already. Returns true when this
 * call won (send the event), false when it was sent before. Atomic, so two taps can't send it twice.
 */
export async function claimCapiEvent(db: Db, id: string, event: CapiFunnelEvent): Promise<boolean> {
  const column = CAPI_COLUMN[event];
  const key = event === "schedule" ? "capiScheduleSentAt" : "capiPurchaseSentAt";
  const rows = await db
    .update(leads)
    .set({ [key]: new Date() })
    .where(and(eq(leads.id, id), isNull(column)))
    .returning({ id: leads.id });
  return rows.length > 0;
}

/** Undoes `claimCapiEvent` when sending failed, so the next status save tries again. */
export async function releaseCapiEvent(db: Db, id: string, event: CapiFunnelEvent): Promise<void> {
  const key = event === "schedule" ? "capiScheduleSentAt" : "capiPurchaseSentAt";
  await db.update(leads).set({ [key]: null }).where(eq(leads.id, id));
}

/** A lead's status history, oldest first. */
export async function getLeadHistory(db: Db, id: string): Promise<LeadStatusChange[]> {
  return db.select().from(leadStatusChanges).where(eq(leadStatusChanges.leadId, id)).orderBy(asc(leadStatusChanges.changedAt));
}

export type ManualLead = { source: ManualLeadSource; status?: LeadStatus };

/** A lead Oscar adds by hand (Instagram, a referral…): just where it came from, plus a code. */
export async function createManualLead(db: Db, lead: ManualLead): Promise<{ id: string; code: string }> {
  const { status = "nuevo", source } = lead;
  const created = await insertLead(db, { source, locale: "es", eventId: crypto.randomUUID() });
  if (status !== "nuevo") await updateLead(db, created.id, { status });
  return created;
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
