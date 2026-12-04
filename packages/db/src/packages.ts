import { and, asc, eq } from "drizzle-orm";
import type { Db } from "./client";
import { type NewPackage, type Package, packages } from "./schema";

/** Visible packages of a service (e.g. "wedding"), collections and extras, in display order. */
export async function listVisiblePackages(db: Db, service: string): Promise<Package[]> {
  return db
    .select()
    .from(packages)
    .where(and(eq(packages.service, service), eq(packages.visible, true)))
    .orderBy(asc(packages.kind), asc(packages.position));
}

/** All packages of a service, hidden ones too (for /admin). */
export async function listPackages(db: Db, service: string): Promise<Package[]> {
  return db.select().from(packages).where(eq(packages.service, service)).orderBy(asc(packages.kind), asc(packages.position));
}

/** Inserts packages whose (service, slug) doesn't exist yet. Never overwrites edits. Returns slugs added. */
export async function insertMissingPackages(db: Db, values: NewPackage[]): Promise<string[]> {
  if (!values.length) return [];
  const rows = await db
    .insert(packages)
    .values(values)
    .onConflictDoNothing({ target: [packages.service, packages.slug] })
    .returning({ slug: packages.slug });
  return rows.map((r) => r.slug);
}

export async function getPackage(db: Db, id: string): Promise<Package | null> {
  const [row] = await db.select().from(packages).where(eq(packages.id, id)).limit(1);
  return row ?? null;
}

/** Editable fields (everything except identity, service and kind). */
export type PackageChanges = Partial<
  Pick<
    NewPackage,
    | "slug"
    | "nameEs"
    | "nameEn"
    | "taglineEs"
    | "taglineEn"
    | "noteEs"
    | "noteEn"
    | "hours"
    | "priceMxn"
    | "highlighted"
    | "engagementIncluded"
    | "featuresEs"
    | "featuresEn"
    | "visible"
  >
>;

export async function updatePackage(db: Db, id: string, changes: PackageChanges): Promise<void> {
  await db.update(packages).set(changes).where(eq(packages.id, id));
}

/** Adds a package at the end of its list (same service + kind). Hidden until made visible. */
export async function createPackage(
  db: Db,
  values: Pick<NewPackage, "service" | "kind" | "slug" | "nameEs">,
): Promise<Package> {
  const siblings = await db
    .select({ position: packages.position })
    .from(packages)
    .where(and(eq(packages.service, values.service), eq(packages.kind, values.kind)));
  const position = siblings.reduce((max, s) => Math.max(max, s.position + 1), 0);
  const [row] = await db.insert(packages).values({ ...values, position, visible: false }).returning();
  if (!row) throw new Error("Insert returned no row");
  return row;
}

/**
 * Moves a package one place up or down among its siblings (same service + kind) and
 * renumbers the list 0..n-1, so the order stays clean even after deletes or imports.
 */
export async function movePackage(db: Db, id: string, direction: "up" | "down"): Promise<void> {
  await db.transaction(async (tx) => {
    const [target] = await tx.select().from(packages).where(eq(packages.id, id)).limit(1);
    if (!target) return;
    const list = await tx
      .select({ id: packages.id })
      .from(packages)
      .where(and(eq(packages.service, target.service), eq(packages.kind, target.kind)))
      .orderBy(asc(packages.position), asc(packages.createdAt));
    const i = list.findIndex((p) => p.id === id);
    const j = direction === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    for (const [position, p] of list.entries()) {
      await tx.update(packages).set({ position }).where(eq(packages.id, p.id));
    }
  });
}
