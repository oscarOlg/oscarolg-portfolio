import { type SQL, inArray, sql } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import type { Db } from "./client";

/**
 * Sets `position` = 0..n-1 following `ids`, in ONE update statement
 * (`SET position = CASE id WHEN … THEN 0 … END`). A single statement is atomic on its own, so this
 * needs no transaction, which matters because Neon's HTTP driver (used on Cloudflare) has none.
 */
export async function setPositions(
  db: Db,
  table: PgTable & { id: PgColumn; position: PgColumn },
  ids: string[],
): Promise<void> {
  if (!ids.length) return;
  const cases: SQL[] = ids.map((id, i) => sql`when ${id}::uuid then ${i}::integer`);
  await db
    .update(table)
    .set({ position: sql`case ${table.id} ${sql.join(cases, sql` `)} end` } as never)
    .where(inArray(table.id, ids));
}

/** Swaps an item with its neighbour in an ordered id list. Returns null if it can't move. */
export function swapped(ids: string[], id: string, direction: "up" | "down"): string[] | null {
  const i = ids.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return null;
  const next = [...ids];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}
