// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyPassword } from "@/lib/auth/password";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
const { generateSetupValues } = await import("./setup-actions");

const form = (password: string, confirm = password) => {
  const fd = new FormData();
  fd.set("password", password);
  fd.set("confirm", confirm);
  return fd;
};

describe("first-run admin setup", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("turns the password into a working hash and makes the missing secrets", async () => {
    vi.stubEnv("ADMIN_PASSWORD_HASH", "");
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("LEAD_IP_SALT", "already-set");
    const result = await generateSetupValues(null, form("una contraseña larga"));
    if (!result || !("values" in result)) throw new Error("expected values");
    expect(result.values.map((v) => v.name)).toEqual(["ADMIN_PASSWORD_HASH", "AUTH_SECRET"]);
    expect(await verifyPassword("una contraseña larga", result.values[0]!.value)).toBe(true);
    expect(result.values[1]!.value).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(result)).not.toContain("una contraseña larga");
  });

  it("rejects short or mismatched passwords", async () => {
    vi.stubEnv("ADMIN_PASSWORD_HASH", "");
    expect(await generateSetupValues(null, form("corta"))).toEqual({ error: "too_short" });
    expect(await generateSetupValues(null, form("una contraseña larga", "otra contraseña larga"))).toEqual({ error: "mismatch" });
  });

  it("refuses once the admin is configured", async () => {
    vi.stubEnv("ADMIN_PASSWORD_HASH", "pbkdf2-sha256:20000:a:b");
    vi.stubEnv("AUTH_SECRET", "x".repeat(64));
    expect(await generateSetupValues(null, form("una contraseña larga"))).toEqual({ error: "already_configured" });
  });
});
