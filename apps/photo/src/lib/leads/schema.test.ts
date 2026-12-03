import { describe, expect, it } from "vitest";
import { normalizePhone, parseLead } from "./schema";

const campaign = {
  coreFields: ["name", "phone", "weddingDate", "message"] as const,
  required: ["message"] as const,
  fields: [{ id: "budget", kind: "select" as const, label: "x", required: true, options: ["A", "B"] }],
};
const c = { ...campaign, coreFields: [...campaign.coreFields], required: [...campaign.required] };

function form(values: Record<string, string>) {
  const fd = new FormData();
  const base = { source: "engagement-giveaway", locale: "es", eventId: "6f1c2a8e-4b9d-4c3e-9a51-2f0e7d6b1a23" };
  for (const [k, v] of Object.entries({ ...base, ...values })) fd.set(k, v);
  return fd;
}

describe("parseLead", () => {
  it("accepts a valid entry and normalizes the phone", () => {
    const r = parseLead(form({ name: "Ana", message: "Hola", "answers.budget": "A", phone: "656 123 4567", weddingDate: "2027-06" }), c);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.phone).toBe("+526561234567");
  });

  it("returns error codes keyed by FormData name", () => {
    const r = parseLead(form({ name: "", "answers.budget": "Z", weddingDate: "junio", phone: "12" }), c);
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.fieldErrors.name).toEqual(["required"]);
      expect(r.fieldErrors.message).toEqual(["required"]);
      expect(r.fieldErrors["answers.budget"]).toEqual(["invalid"]);
      expect(r.fieldErrors.weddingDate).toEqual(["invalid_date"]);
      expect(r.fieldErrors.phone).toEqual(["invalid_phone"]);
    }
  });

  it("rejects a filled honeypot", () => {
    const r = parseLead(form({ name: "Bot", message: "x", "answers.budget": "A", website: "spam.example" }), c);
    expect(r.success).toBe(false);
  });
});

describe("normalizePhone", () => {
  it("guesses the country from the area code", () => {
    expect(normalizePhone("(915) 555-0100")).toBe("+19155550100");
    expect(normalizePhone("+52 656 123 4567")).toBe("+526561234567");
    expect(normalizePhone("ext 12")).toBe("ext 12");
  });
});
