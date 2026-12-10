import type { LeadForResults, LeadStatus } from "@oscarolg/db";
import { describe, expect, it } from "vitest";
import { computeResults, juarezDayStart, parseRange, reachedStep, resultsToCsv } from "./results";

// Fake data only.
let n = 0;
const lead = (statuses: LeadStatus[], overrides: Partial<LeadForResults> = {}): LeadForResults => ({
  id: `lead-${++n}`,
  campaignId: "c1",
  source: "engagement-giveaway",
  status: statuses.at(-1)!,
  replied: false,
  lostReason: null,
  bookedValueMxn: null,
  answers: {},
  createdAt: new Date("2027-01-10T18:00:00Z"),
  statuses,
  ...overrides,
});

const campaigns = [
  { id: "c1", slug: "engagement-giveaway", adSpendMxn: 3000 },
  { id: "c2", slug: "sesion-concepto", adSpendMxn: null },
];

describe("reachedStep", () => {
  it("is the furthest funnel step ever reached, ignoring lost / not selected", () => {
    expect(reachedStep(["nuevo"])).toBe(0);
    expect(reachedStep(["nuevo", "no_seleccionado"])).toBe(0);
    expect(reachedStep(["nuevo", "felicitado", "llamada_agendada", "perdido"])).toBe(2);
    // Skipping steps still counts the earlier ones (marked "apartado" straight away).
    expect(reachedStep(["nuevo", "apartado"])).toBe(6);
  });
});

describe("computeResults", () => {
  const leads = [
    lead(["nuevo", "no_seleccionado"]),
    lead(["nuevo", "felicitado"], { replied: true, answers: { wantsOscar: "Sí, nos encantaría" } }),
    lead(["nuevo", "felicitado", "perdido"], { lostReason: "presupuesto", answers: { wantsOscar: "Por ahora solo la sesión" } }),
    lead(["nuevo", "felicitado", "llamada_agendada", "perdido"], { lostReason: "presupuesto" }),
    lead(["nuevo", "felicitado", "llamada_agendada", "sesion_agendada", "sesion_hecha", "apartado"], {
      bookedValueMxn: 10_000,
      answers: { wantsOscar: "Sí, nos encantaría" },
    }),
    lead(["nuevo", "llamada_agendada"], { campaignId: null, source: "instagram" }),
    lead(["nuevo"], { campaignId: null, source: "contact" }),
  ];
  const rows = computeResults(leads, campaigns);
  const row = (key: string) => rows.find((r) => r.key === key)!;

  it("counts each step as 'reached it or later'", () => {
    expect(row("campaign:engagement-giveaway")).toMatchObject({
      entries: 5,
      winners: 4,
      replied: 3, // replied flag + the two who got to a call
      calls: 2,
      sessions: 1,
      booked: 1,
      lost: 2,
      bookedValueMxn: 10_000,
      topLostReason: "presupuesto",
    });
  });

  it("works out rates and costs", () => {
    const r = row("campaign:engagement-giveaway");
    expect(r.bookedRate).toBeCloseTo(0.2);
    expect(r.costPerEntryMxn).toBe(600);
    expect(r.costPerBookingMxn).toBe(3000);
    expect(r.wantsOscarYesRate).toBeCloseTo(2 / 3);
    // Which answers turn into bookings.
    expect(r.answers.wantsOscar).toEqual({
      "Sí, nos encantaría": { entries: 2, booked: 1 },
      "Por ahora solo la sesión": { entries: 1, booked: 0 },
    });
  });

  it("keeps campaigns without leads or ad spend, with empty rates", () => {
    expect(row("campaign:sesion-concepto")).toMatchObject({ entries: 0, bookedRate: null, costPerEntryMxn: null, wantsOscarYesRate: null, answers: {} });
  });

  it("groups leads without a campaign by source, in a fixed order", () => {
    expect(rows.map((r) => r.key)).toEqual(["campaign:engagement-giveaway", "campaign:sesion-concepto", "source:contact", "source:instagram", "total"]);
    expect(row("source:instagram")).toMatchObject({ label: "Instagram", entries: 1, calls: 1, adSpendMxn: null, costPerEntryMxn: null });
  });

  it("totals everything, with costs over campaign leads only", () => {
    expect(row("total")).toMatchObject({ entries: 7, calls: 3, booked: 1, adSpendMxn: 3000, costPerEntryMxn: 600, costPerBookingMxn: 3000 });
  });

  it("exports CSV with a header row and quotes where needed", () => {
    const csv = resultsToCsv(rows);
    expect(csv.startsWith("﻿Campaña / origen,Inversión MXN,Registros")).toBe(true);
    expect(csv).toContain("engagement-giveaway,3000,5,4,3,2,1,1,20,600,3000,10000,66.7,2,Presupuesto");
    expect(csv.trim().split("\r\n")).toHaveLength(rows.length + 1);
  });
});

describe("dates in Ciudad Juárez", () => {
  it("starts the day at local midnight (UTC−7 in winter, UTC−6 in summer)", () => {
    expect(juarezDayStart("2027-01-10")?.toISOString()).toBe("2027-01-10T07:00:00.000Z");
    expect(juarezDayStart("2027-07-10")?.toISOString()).toBe("2027-07-10T06:00:00.000Z");
    expect(juarezDayStart("nope")).toBeNull();
  });

  it("includes the whole end day", () => {
    const { from, to } = parseRange("2027-01-01", "2027-01-31");
    expect(from?.toISOString()).toBe("2027-01-01T07:00:00.000Z");
    expect(to?.toISOString()).toBe("2027-02-01T07:00:00.000Z");
    expect(parseRange("", "x")).toEqual({});
  });
});
