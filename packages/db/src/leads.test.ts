import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "./client";
import { createCampaign, getCampaign, getCampaignById, isCampaignOpen, setCampaignAdSpend } from "./campaigns";
import {
  countLeadsByStatus,
  createManualLead,
  getLeadHistory,
  listLeadsForResults,
  countLeadsFromIpSince,
  countRateLimitHitsSince,
  deleteLead,
  getLead,
  insertLead,
  getLeadByCode,
  markCapiEventSent,
  undoLastStatusChange,
  listLeads,
  newLeadCode,
  parseLeadCode,
  recordRateLimitHit,
  updateLead,
} from "./leads";
import { createTestDb } from "./testing";

// Fake data only: never use real leads in tests.
const lead = (overrides: Partial<Parameters<typeof insertLead>[1]> = {}) => ({
  source: "contact",
  locale: "es",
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
  it("saves an anonymous lead with a short code", async () => {
    const { id, code } = await insertLead(db, lead({ answers: { budget: "x" } }));
    expect(code).toMatch(/^[2-9A-HJKMNP-Z]{4}$/);
    expect(await getLead(db, id)).toMatchObject({ code, status: "nuevo", replied: false, lostReason: null, answers: { budget: "x" } });
    expect((await getLeadByCode(db, code))?.id).toBe(id);
  });

  it("does not duplicate a lead sent twice with the same eventId", async () => {
    const eventId = randomUUID();
    const first = await insertLead(db, lead({ eventId }));
    const second = await insertLead(db, lead({ eventId, source: "otra" }));
    expect(second).toEqual(first);
    expect((await getLead(db, first.id))?.source).toBe("contact");
  });

  it("makes readable codes and understands what Oscar types", () => {
    for (let i = 0; i < 200; i++) expect(newLeadCode()).not.toMatch(/[01ILO]/);
    expect(parseLeadCode(" #k7m2 ")).toBe("K7M2");
    expect(parseLeadCode("hola mundo")).toBeNull();
  });

  it("counts recent leads per hashed IP", async () => {
    const since = new Date(Date.now() - 1000);
    await insertLead(db, lead({ ipHash: "ip-a" }));
    await insertLead(db, lead({ ipHash: "ip-a" }));
    await insertLead(db, lead({ ipHash: "ip-b" }));
    expect(await countLeadsFromIpSince(db, "ip-a", since)).toBe(2);
    expect(await countLeadsFromIpSince(db, "ip-a", new Date(Date.now() + 60_000))).toBe(0);
  });

  it("moves a lead through the funnel and counts statuses", async () => {
    const { id } = await insertLead(db, lead({ source: "funnel-test" }));
    const before = (await getLead(db, id))!.statusChangedAt;
    await new Promise((r) => setTimeout(r, 5));

    await updateLead(db, id, { replied: true });
    expect((await getLead(db, id))!.statusChangedAt).toEqual(before); // other fields alone don't count

    await updateLead(db, id, { status: "sesion_agendada" });
    const after = (await getLead(db, id))!;
    expect(after.status).toBe("sesion_agendada");
    expect(after.replied).toBe(true);
    expect(after.statusChangedAt.getTime()).toBeGreaterThan(before.getTime());

    const counts = await countLeadsByStatus(db);
    expect(counts.sesion_agendada).toBeGreaterThanOrEqual(1);
    expect(Object.keys(counts)).toHaveLength(9);
    expect((await listLeads(db, { status: "sesion_agendada" })).map((l) => l.id)).toContain(id);
  });

  it("keeps a status history and the lost / booked details", async () => {
    const { id } = await insertLead(db, lead({ source: "history-test" }));
    await updateLead(db, id, { status: "felicitado", replied: true });
    await updateLead(db, id, { status: "felicitado" }); // same status: no new history row
    await updateLead(db, id, { status: "perdido", lostReason: "presupuesto" });

    expect((await getLeadHistory(db, id)).map((h) => h.status)).toEqual(["nuevo", "felicitado", "perdido"]);
    expect(await getLead(db, id)).toMatchObject({ replied: true, lostReason: "presupuesto" });

    await updateLead(db, id, { status: "apartado", lostReason: null, bookedValueMxn: 10_000 });
    expect(await getLead(db, id)).toMatchObject({ status: "apartado", lostReason: null, bookedValueMxn: 10_000 });
  });

  it("adds a manual lead with its source, a code and a starting status", async () => {
    const { id, code } = await createManualLead(db, { source: "instagram", status: "llamada_agendada" });
    expect(await getLead(db, id)).toMatchObject({ source: "instagram", campaignId: null, code, status: "llamada_agendada" });
    expect((await getLeadHistory(db, id)).map((h) => h.status)).toEqual(["nuevo", "llamada_agendada"]);
    expect((await listLeads(db, { source: "instagram" })).map((l) => l.id)).toContain(id);
  });

  it("lists leads in a date range with every status they had", async () => {
    const from = new Date();
    await new Promise((r) => setTimeout(r, 5));
    const { id } = await insertLead(db, lead({ source: "range-test" }));
    await updateLead(db, id, { status: "sesion_hecha" });
    await updateLead(db, id, { status: "perdido" });

    const row = (await listLeadsForResults(db, { from })).find((r) => r.id === id)!;
    expect(row.statuses.sort()).toEqual(["nuevo", "perdido", "sesion_hecha"]);
    expect(await listLeadsForResults(db, { to: from })).not.toContainEqual(expect.objectContaining({ id }));
  });
});

describe("Conversions API booking events", () => {
  it("records when an event reached Meta", async () => {
    const { id } = await insertLead(db, lead({ fbp: "fb.1.1.1" }));
    expect((await getLead(db, id))?.capiPurchaseSentAt).toBeNull();
    await markCapiEventSent(db, id, "purchase");
    expect((await getLead(db, id))?.capiPurchaseSentAt).toBeInstanceOf(Date);
    expect((await getLead(db, id))?.capiScheduleSentAt).toBeNull();
  });
});

describe("undoLastStatusChange", () => {
  it("removes a wrong tap from the history and restores the previous status", async () => {
    const { id } = await insertLead(db, lead());
    await updateLead(db, id, { status: "felicitado" });
    await new Promise((r) => setTimeout(r, 5));
    await updateLead(db, id, { status: "apartado" }); // wrong tap
    expect(await undoLastStatusChange(db, id)).toBe("felicitado");
    expect((await getLead(db, id))?.status).toBe("felicitado");
    expect((await getLeadHistory(db, id)).map((h) => h.status)).toEqual(["nuevo", "felicitado"]);
    await undoLastStatusChange(db, id);
    expect(await undoLastStatusChange(db, id)).toBeNull(); // "nuevo" is the start: nothing to undo
  });
});

describe("campaign ad spend", () => {
  it("saves and clears the ad spend", async () => {
    const campaign = await createCampaign(db, {
      slug: "ad-spend-test", type: "giveaway", active: true,
      copy: { es: copy("Prueba") }, images: { hero: null, gallery: [] }, fields: [], whatsappTemplate: { es: "Hola" },
    });
    await setCampaignAdSpend(db, campaign.id, 2500);
    expect((await getCampaignById(db, campaign.id))?.adSpendMxn).toBe(2500);
    await setCampaignAdSpend(db, campaign.id, null);
    expect((await getCampaignById(db, campaign.id))?.adSpendMxn).toBeNull();
  });
});

describe("deleteLead", () => {
  it("removes the lead for good", async () => {
    const { id } = await insertLead(db, lead());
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
