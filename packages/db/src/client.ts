import { neon } from "@neondatabase/serverless";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzleNeonHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Any Drizzle Postgres database with our schema: Neon over HTTP (production), node-postgres
 * (local Postgres), or the in-memory PGlite used in tests. Queries take this type so the same code
 * runs everywhere.
 *
 * No `db.transaction()` in shared queries: Neon's HTTP driver doesn't support interactive
 * transactions. Multi-row changes are single statements instead (see order.ts).
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set. Add it to .env.local (see packages/db/README.md).");
    this.name = "DatabaseNotConfiguredError";
  }
}

const isLocal = (url: string) => /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);

const globalForDb = globalThis as unknown as { __oscarolgLocalDb?: Db };

/**
 * The app's database.
 * - Neon (production, previews): Neon's serverless HTTP driver. Each query is one fetch() with
 *   nothing kept open, which Cloudflare Workers require (an open socket can't be shared between
 *   requests there). Works with the pooled or the direct URL.
 * - Local Postgres (`localhost` in DATABASE_URL): node-postgres pool, for development only.
 */
export function getDb(): Db {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DatabaseNotConfiguredError();
  if (isLocal(url)) {
    // One pool per dev server; globalThis keeps it across hot reloads.
    globalForDb.__oscarolgLocalDb ??= drizzleNodePg(new Pool({ connectionString: url, max: 5 }), { schema }) as unknown as Db;
    return globalForDb.__oscarolgLocalDb;
  }
  // Cheap to create (no connection), so a fresh one per call is fine and never crosses requests.
  return drizzleNeonHttp(neon(url), { schema }) as unknown as Db;
}
