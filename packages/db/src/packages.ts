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
