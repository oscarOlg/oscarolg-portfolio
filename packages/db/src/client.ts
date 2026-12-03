import { attachDatabasePool } from "@vercel/functions";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Any Drizzle Postgres database with our schema: the real one (node-postgres → Neon) or the
 * in-memory PGlite used in tests. Query functions take this type so tests use the same code.
 */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set. Add it to .env.local (see packages/db/README.md).");
    this.name = "DatabaseNotConfiguredError";
  }
}

// One pool per server instance. `globalThis` keeps it across hot reloads in `next dev`.
const globalForDb = globalThis as unknown as { __oscarolgDb?: Db };

/**
 * The app's database. Uses the **pooled** Neon URL (host contains `-pooler`): many short
 * serverless requests share a few real connections. Migrations use the direct URL instead.
 */
export function getDb(): Db {
  if (globalForDb.__oscarolgDb) return globalForDb.__oscarolgDb;
  const url = process.env.DATABASE_URL;
  if (!url) throw new DatabaseNotConfiguredError();

  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 });
  // On Vercel Fluid compute this closes idle connections before the function is suspended.
  // Elsewhere it does nothing.
  attachDatabasePool(pool);

  const db = drizzle(pool, { schema });
  globalForDb.__oscarolgDb = db;
  return db;
}
