import { defineConfig } from "drizzle-kit";

// `db:generate` only reads the schema (no database needed).
// `db:migrate` needs the DIRECT (non-pooled) Neon URL: migrations use session features the pooler lacks.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./migrations",
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
  strict: true,
});
