import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "./client";
import { createCampaign, getCampaign, isCampaignOpen } from "./campaigns";
import {
  countLeadsByStatus,
  countLeadsFromIpSince,
  countRateLimitHitsSince,
  deleteLead,
  getLead,
  insertLead,
  listLeads,
  recordRateLimitHit,
  updateLead,
} from "./leads";
import { createTestDb } from "./testing";

// Fake data only: never use real leads in tests.
const lead = (overrides: Partial<Parameters<typeof insertLead>[1]> = {}) => ({
  source: "contact",
  locale: "es",
  name: "Pareja de Prueba",
  eventId: randomUUID(),
  ...overrides,
});

const copy = (title: string) => ({
  metaTitle: title, metaDescription: "", title, intro: "", cta: "", stepsTitle: "", steps: [],
  formTitle: "", formIntro: "", aboutTitle: "", about: [],
});

let db: Db;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDb());
});
afterAll(async () => {
  await close();
});

describe("campaigns", () => {
  it("returns the campaign in the requested language, falling back to Spanish", async () => {
    await createCampaign(db, {
      slug: "prueba-giveaway",
      type: "giveaway",
      active: true,
      copy: { es: copy("Sesión gratis"), en: copy("Free session") },
      coreFields: ["partnerName", "phone", "weddingDate", "message"],
      fields: [
        { id: "hasPhotographer", kind: "select", label: { es: "¿Ya tienen fotógrafo?" }, required: true, options: { es: ["Sí", "No"], en: ["Yes", "No"] } },
      ],
      requiredCoreFields: ["phone"],
      whatsappTemplate: { es: "Hola Oscar, somos {couple}" },
    });

    const es = await getCampaign(db, "prueba-giveaway", "es");
    const en = await getCampaign(db, "prueba-giveaway", "en");
    expect(es?.copy.title).toBe("Sesión gratis");
    expect(en?.copy.title).toBe("Free session");
    expect(en?.fields[0]).toEqual({ id: "hasPhotographer", kind: "select", label: "¿Ya tienen fotógrafo?", required: true, options: ["Yes", "No"] });
    expect(en?.whatsappTemplate).toBe("Hola Oscar, somos {couple}"); // no English yet → Spanish
    expect(es?.required).toEqual(["phone"]);
    expect(es?.coreFields).toEqual(["partnerName", "phone", "weddingDate", "message"]);
    expect(es?.images).toEqual({ hero: null, gallery: [] });
    expect(await getCampaign(db, "no-existe", "es")).toBeNull();
  });

  it("knows when a campaign is open", () => {
    const now = new Date("2027-01-15T12:00:00Z");
    expect(isCampaignOpen({ active: true, startsAt: null, endsAt: null }, now)).toBe(true);
    expect(isCampaignOpen({ active: false, startsAt: null, endsAt: null }, now)).toBe(false);
    expect(isCampaignOpen({ active: true, startsAt: new Date("2027-02-01"), endsAt: null }, now)).toBe(false);
    expect(isCampaignOpen({ active: true, startsAt: null, endsAt: new Date("2027-01-01") }, now)).toBe(false);
  });
});

describe("leads", () => {
  it("saves a lead with defaults", async () => {
    const id = await insertLead(db, lead({ weddingDate: "2027-10-01", weddingDatePrecision: "month", answers: { budget: "x" } }));
    const saved = await getLead(db, id);
    expect(saved).toMatchObject({ status: "new", weddingDate: "2027-10-01", weddingDatePrecision: "month", answers: { budget: "x" } });
  });

  it("does not duplicate a lead sent twice with the same eventId", async () => {
    const eventId = randomUUID();
    const first = await insertLead(db, lead({ eventId }));
    const second = await insertLead(db, lead({ eventId, name: "Otro nombre" }));
    expect(second).toBe(first);
    expect((await getLead(db, first))?.name).toBe("Pareja de Prueba");
  });

  it("counts recent leads per hashed IP", async () => {
    const since = new Date(Date.now() - 60_000);
    await insertLead(db, lead({ ipHash: "ip-a" }));
    await insertLead(db, lead({ ipHash: "ip-a" }));
    await insertLead(db, lead({ ipHash: "ip-b" }));
    expect(await countLeadsFromIpSince(db, "ip-a", since)).toBe(2);
    expect(await countLeadsFromIpSince(db, "ip-a", new Date(Date.now() + 60_000))).toBe(0);
  });

  it("moves a lead through the funnel and counts statuses", async () => {
    const id = await insertLead(db, lead({ source: "funnel-test" }));
    const before = (await getLead(db, id))!.statusChangedAt;
    await new Promise((r) => setTimeout(r, 5));

    await updateLead(db, id, { notes: "Llamar el lunes" });
    expect((await getLead(db, id))!.statusChangedAt).toEqual(before); // notes alone don't count

    await updateLead(db, id, { status: "session_offered" });
    const after = (await getLead(db, id))!;
    expect(after.status).toBe("session_offered");
    expect(after.notes).toBe("Llamar el lunes");
    expect(after.statusChangedAt.getTime()).toBeGreaterThan(before.getTime());

    const counts = await countLeadsByStatus(db);
    expect(counts.session_offered).toBeGreaterThanOrEqual(1);
    expect(Object.keys(counts).sort()).toEqual(["booked", "lost", "new", "session_done", "session_offered"]);

    const offered = await listLeads(db, { status: "session_offered" });
    expect(offered.map((l) => l.id)).toContain(id);
  });
});

describe("deleteLead", () => {
  it("removes the lead for good", async () => {
    const id = await insertLead(db, lead());
    expect(await deleteLead(db, id)).toBe(true);
    expect(await getLead(db, id)).toBeNull();
    expect(await deleteLead(db, id)).toBe(false);
  });
});

describe("rate limit log", () => {
  it("counts hits per key in a time window", async () => {
    const since = new Date(Date.now() - 60_000);
    await recordRateLimitHit(db, "login:abc");
    await recordRateLimitHit(db, "login:abc");
    expect(await countRateLimitHitsSince(db, "login:abc", since)).toBe(2);
    expect(await countRateLimitHitsSince(db, "login:other", since)).toBe(0);
  });
});
