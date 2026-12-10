// @vitest-environment node
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";
import { SESSION_TTL_SECONDS, createSessionToken, verifySessionToken } from "./session-token";

const SECRET = "test-secret-that-is-at-least-32-characters-long";

describe("password", () => {
  it("verifies the right password and rejects others", async () => {
    const stored = await hashPassword("contraseña larga de prueba");
    expect(stored).toMatch(/^pbkdf2-sha256:20000:[\w-]+:[\w-]+$/);
    expect(await verifyPassword("contraseña larga de prueba", stored)).toBe(true);
    expect(await verifyPassword("otra", stored)).toBe(false);
    expect(await verifyPassword("x", "not-a-hash")).toBe(false);
  });

  it("rejects tampered or unknown hashes without burning CPU", async () => {
    const stored = await hashPassword("abc");
    const [, , salt, hash] = stored.split(":");
    expect(await verifyPassword("abc", `pbkdf2-sha256:999999999:${salt}:${hash}`)).toBe(false);
    expect(await verifyPassword("abc", `scrypt:16384:8:1:${salt}:${hash}`)).toBe(false);
    expect(await verifyPassword("abc", `pbkdf2-sha256:20000:!!!:${hash}`)).toBe(false);
  });

  it("stays well under Cloudflare's 10 ms CPU budget", async () => {
    const stored = await hashPassword("una contraseña larga");
    // process.cpuUsage() counts the whole process, so other test files running in parallel add noise.
    // The fastest of 5 runs is the honest number (≈4 ms on a normal machine).
    let best = Infinity;
    for (let i = 0; i < 5; i++) {
      const start = process.cpuUsage();
      await verifyPassword("una contraseña larga", stored);
      const used = process.cpuUsage(start);
      best = Math.min(best, (used.user + used.system) / 1000);
    }
    expect(best).toBeLessThan(10);
  });

  it("uses a new salt each time", async () => {
    expect(await hashPassword("igual")).not.toBe(await hashPassword("igual"));
  });
});

describe("session token", () => {
  it("accepts its own token until it expires", async () => {
    const now = Date.UTC(2027, 0, 1);
    const token = await createSessionToken(SECRET, now);
    expect(await verifySessionToken(token, SECRET, now)).toBe(true);
    expect(await verifySessionToken(token, SECRET, now + (SESSION_TTL_SECONDS - 1) * 1000)).toBe(true);
    expect(await verifySessionToken(token, SECRET, now + (SESSION_TTL_SECONDS + 1) * 1000)).toBe(false);
  });

  it("rejects tokens signed with another secret, edited, or malformed", async () => {
    const token = await createSessionToken(SECRET);
    expect(await verifySessionToken(token, `${SECRET}-rotated`)).toBe(false);

    const [, sig] = token.split(".");
    const forged = `${btoa(JSON.stringify({ exp: 9999999999 })).replace(/=+$/, "")}.${sig}`;
    expect(await verifySessionToken(forged, SECRET)).toBe(false);

    for (const bad of [undefined, "", "abc", "a.b", "a.!!!"]) expect(await verifySessionToken(bad, SECRET)).toBe(false);
    expect(await verifySessionToken(token, undefined)).toBe(false);
  });

  it("refuses a short secret", async () => {
    await expect(createSessionToken("short")).rejects.toThrow(/32 characters/);
  });
});
