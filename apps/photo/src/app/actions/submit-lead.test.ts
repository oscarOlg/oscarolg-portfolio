// @vitest-environment node
// Integration test: the real action against a real (in-memory) Postgres with the real migrations.
import { type Db, createCampaign, getLead, listLeads } from "@oscarolg/db";
import { createTestDb } from "@oscarolg/db/testing";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  db: null as unknown,
  dbDown: false,
  ip: "203.0.113.10",
  cookies: {} as Record<string, string>,
}));

vi.mock("server-only", () => ({}));
const meta = vi.hoisted(() => ({ events: [] as Record<string, unknown>[], pending: [] as (() => unknown)[] }));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => meta.pending.push(fn) }));
vi.mock("@/lib/tracking/meta-capi", () => ({
  sendMetaLeadEvent: async (input: Record<string, unknown>) => {
    meta.events.push(input);
  },
}));
let ipCounter = 0;

/** Runs what after() queued (Next does this once the response is sent). */
async function flushAfter() {
  while (meta.pending.length) await meta.pending.shift()!();
}
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": `${state.ip}, 10.0.0.1`, "user-agent": "TestBrowser/1.0" }),
  cookies: async () => ({ get: (name: string) => (name in state.cookies ? { value: state.cookies[name] } : undefined) }),
}));
vi.mock("@oscarolg/db", async (importOriginal) => {
  const real = await importOriginal<typeof import("@oscarolg/db")>();
  return {
    ...real,
    getDb: () => {
      if (state.dbDown) throw new real.DatabaseNotConfiguredError();
      return state.db;
    },
  };
});

const { submitLead } = await import("./submit-lead");

let close: () => Promise<void>;
beforeAll(async () => {
  const t = await createTestDb();
  state.db = t.db;
  close = t.close;
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "+52 656 000 0000";
  await createCampaign(t.db, {
    slug: "engagement-giveaway",
    type: "giveaway",
    active: true,
    copy: { es: { metaTitle: "t", metaDescription: "", title: "t", intro: "", cta: "", stepsTitle: "", steps: [], formTitle: "", formIntro: "", aboutTitle: "", about: [] } },
    coreFields: ["partnerName", "phone", "weddingDate", "message"],
    fields: [{ id: "hasPhotographer", kind: "select", label: { es: "¿Ya tienen fotógrafo?" }, required: true, options: { es: ["Sí", "No"] } }],
    requiredCoreFields: ["phone"],
    whatsappTemplate: { es: "¡Hola, Oscar! Queremos participar 💍\n\n{details}" },
  });
});
afterAll(async () => close());
beforeEach(() => {
  meta.events.length = 0;
  meta.pending.length = 0;
  state.dbDown = false;
  // A different IP per test (counted, not random: a random pick could repeat and trip the rate limit).
  state.ip = `203.0.113.${++ipCounter}`;
  state.cookies = {};
});

function form(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
}

const giveawayEntry = (extra: Record<string, string> = {}) =>
  form({
    source: "engagement-giveaway",
    locale: "es",
    name: "Ana",
    partnerName: "Luis",
    phone: "656 123 4567",
    weddingDate: "2027-10",
    message: "Nuestra historia de prueba.",
    "answers.hasPhotographer": "No",
    eventId: randomUUID(),
    utm_source: "facebook",
    fbclid: "abc123",
    ...extra,
  });

describe("submitLead", () => {
  it("saves a giveaway entry and returns the WhatsApp link", async () => {
    state.cookies = { _fbp: "fb.1.1.111" };
    const result = await submitLead(null, giveawayEntry());
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const url = new URL(result.whatsappUrl);
    expect(url.origin + url.pathname).toBe("https://wa.me/526560000000");
    expect(url.searchParams.get("text")).toContain("Queremos participar");
    expect(url.searchParams.get("text")).toContain("Fecha de boda: octubre de 2027");
    expect(url.searchParams.get("text")).toContain("¿Ya tienen fotógrafo? No");

    const saved = await getLead(state.db as Db, result.leadId!);
    // The message ends with the lead's code, so Oscar can find it in /admin.
    expect(url.searchParams.get("text")).toMatch(new RegExp(`\n\nCódigo: #${saved!.code}$`));
    // Anonymous metrics only (ADR 0011): no name, phone, date or story in the database.
    expect(saved).toMatchObject({
      source: "engagement-giveaway",
      status: "nuevo",
      answers: { hasPhotographer: "No" },
      utmSource: "facebook",
      fbp: "fb.1.1.111",
      eventId: result.eventId,
    });
    expect(saved?.fbc).toMatch(/^fb\.1\.\d+\.abc123$/);
    expect(saved?.campaignId).not.toBeNull();
    expect(saved?.ipHash).toHaveLength(64); // hashed, never the raw IP
    expect(saved?.ipHash).not.toContain("203.0.113");
  });

  it("keeps only multiple-choice answers, never free text (ADR 0011)", async () => {
    const result = await submitLead(
      null,
      form({
        source: "sesion-concepto",
        locale: "es",
        name: "Ana",
        eventId: randomUUID(),
        "answers.conceptType": "Una película o serie",
        "answers.concept": "Nuestra idea secreta de prueba",
        "answers.hasPhotographer": "Todavía no",
        "answers.wantsOscar": "Nos gustaría conocer más",
        "answers.weddingType": "Civil",
        "answers.budget": "Aún no lo sabemos",
        "answers.callTime": "Fin de semana",
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(new URL(result.whatsappUrl).searchParams.get("text")).toContain("Nuestra idea secreta de prueba");
    const saved = await getLead(state.db as Db, result.leadId!);
    expect(saved?.answers).toEqual({ conceptType: "Una película o serie", hasPhotographer: "Todavía no", wantsOscar: "Nos gustaría conocer más", weddingType: "Civil", budget: "Aún no lo sabemos", callTime: "Fin de semana" });
    expect(JSON.stringify(saved)).not.toContain("Ana");
  });

  it("saves English answers in Spanish, so Resultados counts them together", async () => {
    const result = await submitLead(
      null,
      form({
        source: "sesion-concepto",
        locale: "en",
        name: "Sam",
        eventId: randomUUID(),
        "answers.conceptType": "A movie or show",
        "answers.hasPhotographer": "Not yet",
        "answers.wantsOscar": "We'd like to know more",
        "answers.weddingType": "Civil",
        "answers.budget": "We don't know yet",
        "answers.callTime": "Weekend",
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const saved = await getLead(state.db as Db, result.leadId!);
    expect(saved?.answers).toEqual({ conceptType: "Una película o serie", hasPhotographer: "Todavía no", wantsOscar: "Nos gustaría conocer más", weddingType: "Civil", budget: "Aún no lo sabemos", callTime: "Fin de semana" });
  });

  it("applies the campaign's rules, but never requires the removed phone field", async () => {
    // The row above still lists phone as required (an older DB row); the form has no phone input (ADR 0011).
    const result = await submitLead(null, giveawayEntry({ phone: "", "answers.hasPhotographer": "" }));
    expect(result).toEqual({
      ok: false,
      fieldErrors: { "answers.hasPhotographer": ["required"] },
    });
  });

  it("makes an eventId when the browser didn't send one (no JavaScript)", async () => {
    const fd = giveawayEntry();
    fd.delete("eventId");
    const result = await submitLead(null, fd);
    expect(result.ok && result.eventId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("saves one lead when the same submission arrives twice", async () => {
    const eventId = randomUUID();
    const a = await submitLead(null, giveawayEntry({ eventId }));
    const b = await submitLead(null, giveawayEntry({ eventId }));
    expect(a.ok && b.ok && a.leadId === b.leadId).toBe(true);
  });

  it("rate-limits a visitor after 5 leads in 10 minutes", async () => {
    for (let i = 0; i < 5; i++) expect((await submitLead(null, giveawayEntry())).ok).toBe(true);
    expect(await submitLead(null, giveawayEntry())).toEqual({ ok: false, fieldErrors: {}, formError: "rate_limited" });
  });

  it("silently drops bots that fill the honeypot", async () => {
    const before = (await listLeads(state.db as Db, {}, 1000)).length;
    const result = await submitLead(null, giveawayEntry({ website: "http://spam.example" }));
    expect(result).toMatchObject({ ok: true, leadId: null });
    expect((await listLeads(state.db as Db, {}, 1000)).length).toBe(before);
  });

  it("still sends the couple to WhatsApp when the database is down, and logs no personal data", async () => {
    state.dbDown = true;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    // With the DB down the JSON fixture's rules apply, so use answers from its option lists.
    const result = await submitLead(
      null,
      giveawayEntry({ "answers.hasPhotographer": "Todavía no", "answers.wantsOscar": "Nos gustaría conocer más", "answers.weddingType": "Civil", "answers.budget": "Aún no lo sabemos", "answers.callTime": "Fin de semana" }),
    );
    expect(result).toMatchObject({ ok: true, leadId: null });
    expect(result.ok && result.whatsappUrl).toContain("https://wa.me/");
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).not.toContain("Ana");
    expect(logged).not.toContain("656 123 4567");
    log.mockRestore();
  });

  it("uses the JSON campaign fixture when the database can't be reached", async () => {
    state.dbDown = true;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await submitLead(
      null,
      form({
        source: "engagement-giveaway",
        locale: "es",
        name: "Ana",
        message: "Historia de prueba.",
        "answers.hasPhotographer": "Todavía no",
        "answers.wantsOscar": "Nos gustaría conocer más",
        "answers.weddingType": "Civil",
        "answers.budget": "Aún no lo sabemos",
        "answers.callTime": "Fin de semana",
        eventId: randomUUID(),
      }),
    );
    log.mockRestore();
    expect(result.ok).toBe(true);
    const text = result.ok ? new URL(result.whatsappUrl).searchParams.get("text") : "";
    expect(text).toContain("Queremos participar en el giveaway"); // fixture template, not the default
    expect(text).toContain("Todavía no"); // campaign answers kept
  });

  it("sends Meta's server-side Lead after the response, with the browser's eventId", async () => {
    state.cookies = { _fbp: "fb.1.1.222" };
    const eventId = randomUUID();
    const result = await submitLead(null, giveawayEntry({ eventId, locale: "en" }));
    expect(result.ok).toBe(true);
    expect(meta.events).toHaveLength(0); // nothing before the response
    await flushAfter();
    expect(meta.events[0]).not.toHaveProperty("name"); // ADR 0011: no name or phone to Meta
    expect(meta.events[0]).not.toHaveProperty("phone");
    expect(meta.events).toEqual([
      expect.objectContaining({
        eventId,
        eventSourceUrl: "https://www.oscarolgphoto.com/en/landing/engagement-giveaway",
        contentName: "engagement-giveaway",
        contentCategory: "giveaway",
        ip: state.ip,
        userAgent: "TestBrowser/1.0",
        fbp: "fb.1.1.222",
      }),
    ]);
  });

  it("still tells Meta when the database is down, but not for bots or rate limits", async () => {
    state.dbDown = true;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await submitLead(null, giveawayEntry({ "answers.hasPhotographer": "Todavía no", "answers.wantsOscar": "Nos gustaría conocer más", "answers.weddingType": "Civil", "answers.budget": "Aún no lo sabemos", "answers.callTime": "Fin de semana" }));
    log.mockRestore();
    await flushAfter();
    expect(meta.events).toHaveLength(1);

    state.dbDown = false;
    meta.events.length = 0;
    await submitLead(null, giveawayEntry({ website: "http://spam.example" }));
    for (let i = 0; i < 6; i++) await submitLead(null, giveawayEntry());
    await flushAfter();
    expect(meta.events).toHaveLength(5); // honeypot: none; 6th entry was rate-limited
  });

  it("works for the general contact form", async () => {
    const result = await submitLead(null, form({ source: "contact", locale: "en", name: "Sam", eventId: randomUUID() }));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(new URL(result.whatsappUrl).searchParams.get("text")).toMatch(
        /^Hi Oscar! I'd love to talk about photos for our wedding\.\n\nNames: Sam\n\nCode: #[2-9A-Z]{4}$/,
      );
    }
  });
});
