import { afterEach, describe, expect, it, vi } from "vitest";
import { DatabaseNotConfiguredError, getDb } from "./client";

describe("getDb", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("needs DATABASE_URL", () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(() => getDb()).toThrow(DatabaseNotConfiguredError);
  });

  it("uses Neon's HTTP driver for Neon URLs (no open connection, safe on Cloudflare)", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@ep-test-123-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require");
    const db = getDb() as unknown as { session: { constructor: { name: string } } };
    expect(db.session.constructor.name).toBe("NeonHttpSession");
  });

  it("uses node-postgres for a local database", () => {
    vi.stubEnv("DATABASE_URL", "postgres://postgres@127.0.0.1:54329/postgres");
    const db = getDb() as unknown as { session: { constructor: { name: string } } };
    expect(db.session.constructor.name).toBe("NodePgSession");
  });
});
