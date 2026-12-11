// @vitest-environment node
import { type Db, getLead, insertLead, updateLead } from "@oscarolg/db";
import { createTestDb } from "@oscarolg/db/testing";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@oscarolg/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@oscarolg/db")>()),
  getDb: () => state.db,
}));

import { syncFunnelEvents } from "./funnel-events";

let close: () => Promise<void>;
const sent: { event_name: string; event_id: string; custom_data: Record<string, unknown> }[] = [];
let metaUp = true;

beforeAll(async () => {
  const t = await createTestDb();
  state.db = t.db;
  close = t.close;
  vi.stubEnv("NEXT_PUBLIC_FB_PIXEL_ID", "123");
  vi.stubEnv("META_CAPI_ACCESS_TOKEN", "test-token");
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    if (!metaUp) return new Response("down", { status: 500 });
    const body = JSON.parse(init.body);
    // The token travels in the body, never in the URL (URLs end up in logs).
    if (url.includes("access_token") || body.access_token !== "test-token") return new Response("bad", { status: 400 });
    sent.push(...body.data);
    return new Response("{}", { status: 200 });
  });
});
afterAll(async () => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  await close();
});
beforeEach(() => {
  sent.length = 0;
  metaUp = true;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const db = () => state.db as Db;
// Fake data only.
const newLead = (fbp: string | null = "fb.1.1.999") =>
  insertLead(db(), { source: "engagement-giveaway", locale: "es", eventId: crypto.randomUUID(), fbp });

describe("bookings back to Meta (ADR 0011)", () => {
  it("sends Schedule and Purchase once each, with the booked value", async () => {
    const { id } = await newLead();
    await updateLead(db(), id, { status: "llamada_agendada" });
    await syncFunnelEvents(id);
    expect(sent.map((e) => e.event_name)).toEqual(["Schedule"]);

    await updateLead(db(), id, { status: "apartado" });
    await syncFunnelEvents(id);
    expect(sent).toHaveLength(1); // booked but no value yet: Purchase waits

    await updateLead(db(), id, { bookedValueMxn: 10_000 });
    await syncFunnelEvents(id);
    await syncFunnelEvents(id); // a second save sends nothing new
    expect(sent.map((e) => e.event_name)).toEqual(["Schedule", "Purchase"]);
    expect(sent[1]).toMatchObject({ event_id: `${id}-purchase`, custom_data: { value: 10_000, currency: "MXN" } });
  });

  it("retries next time if Meta was down", async () => {
    const { id } = await newLead();
    await updateLead(db(), id, { status: "llamada_agendada" });
    metaUp = false;
    await syncFunnelEvents(id);
    expect((await getLead(db(), id))?.capiScheduleSentAt).toBeNull();
    metaUp = true;
    await syncFunnelEvents(id);
    expect(sent.map((e) => e.event_name)).toEqual(["Schedule"]);
  });

  it("skips leads without Meta cookies (manual leads)", async () => {
    const { id } = await newLead(null);
    await updateLead(db(), id, { status: "apartado", bookedValueMxn: 10_000 });
    await syncFunnelEvents(id);
    expect(sent).toHaveLength(0);
  });
});
