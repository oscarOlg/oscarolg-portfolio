import { and, count, desc, eq, gte, type SQL } from "drizzle-orm";
import type { Db } from "./client";
import { type Lead, type LeadStatus, type NewLead, leads, rateLimitHits } from "./schema";

/**
 * Saves a lead and returns its id. Saving the same `eventId` twice (double tap, retry) returns
 * the first lead's id instead of creating a duplicate.
 */
export async function insertLead(db: Db, values: NewLead): Promise<string> {
  const [inserted] = await db
    .insert(leads)
    .values(values)
    .onConflictDoNothing({ target: leads.eventId })
    .returning({ id: leads.id });
  if (inserted) return inserted.id;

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

export type LeadFilter = { status?: LeadStatus; campaignId?: string };

export async function listLeads(db: Db, filter: LeadFilter = {}, limit = 100): Promise<Lead[]> {
  const where: SQL[] = [];
  if (filter.status) where.push(eq(leads.status, filter.status));
  if (filter.campaignId) where.push(eq(leads.campaignId, filter.campaignId));
  return db
    .select()
    .from(leads)
    .where(where.length ? and(...where) : undefined)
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
    .where(filter.campaignId ? eq(leads.campaignId, filter.campaignId) : undefined)
    .groupBy(leads.status);
  const result: Record<LeadStatus, number> = { new: 0, session_offered: 0, session_done: 0, booked: 0, lost: 0 };
  for (const r of rows) result[r.status] = r.n;
  return result;
}

export async function updateLead(
  db: Db,
  id: string,
  changes: { status?: LeadStatus; notes?: string | null },
): Promise<void> {
  const current = await getLead(db, id);
  if (!current) return;
  const statusChanged = changes.status !== undefined && changes.status !== current.status;
  await db
    .update(leads)
    .set({
      ...(changes.status !== undefined ? { status: changes.status } : {}),
      ...(changes.notes !== undefined ? { notes: changes.notes } : {}),
      ...(statusChanged ? { statusChangedAt: new Date() } : {}),
    })
    .where(eq(leads.id, id));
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
