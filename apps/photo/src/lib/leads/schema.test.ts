import { describe, expect, it } from "vitest";
import { formDataToObject, parseWeddingDate, validateLead, type LeadFormConfig } from "./schema";

const valid = { source: "engagement-giveaway", locale: "es", name: "Ana", answers: {} };

const giveaway: LeadFormConfig = {
  required: ["phone"],
  fields: [
    { id: "hasPhotographer", kind: "select", label: "¿Ya tienen fotógrafo?", required: true, options: ["Sí", "No"] },
    { id: "budget", kind: "text", label: "Presupuesto", required: false },
  ],
};

describe("parseWeddingDate", () => {
  it("accepts real days and months only", () => {
    expect(parseWeddingDate("2027-02-28")).toEqual({ date: "2027-02-28", precision: "day" });
    expect(parseWeddingDate("2027-10")).toEqual({ date: "2027-10-01", precision: "month" });
    expect(parseWeddingDate("2027-02-30")).toBeNull();
    expect(parseWeddingDate("2027-13")).toBeNull();
    expect(parseWeddingDate("16/10/2027")).toBeNull();
  });
});

describe("formDataToObject", () => {
  it("groups answers.<id> fields", () => {
    const fd = new FormData();
    fd.set("name", "Ana");
    fd.set("answers.budget", "algo");
    expect(formDataToObject(fd)).toEqual({ name: "Ana", answers: { budget: "algo" } });
  });
});

describe("validateLead", () => {
  it("accepts the minimum contact form and drops empty optionals", () => {
    const result = validateLead({ ...valid, source: "contact", partnerName: "  ", venue: "" }, null);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Ana");
      expect(result.data.partnerName).toBeUndefined();
      expect(result.data.answers).toEqual({});
    }
  });

  it("returns error codes keyed by field name", () => {
    const result = validateLead(
      { source: "contact", locale: "fr", name: "", phone: "12", weddingDate: "mañana", message: "x".repeat(3001), answers: {} },
      null,
    );
    expect(result).toEqual({
      success: false,
      fieldErrors: {
        locale: ["invalid"],
        name: ["required"],
        phone: ["invalid_phone"],
        weddingDate: ["invalid_date"],
        message: ["too_long"],
      },
    });
  });

  it("applies the campaign's required core fields and extra questions", () => {
    const result = validateLead({ ...valid, answers: { hasPhotographer: "Tal vez", unknown: "x" } }, giveaway);
    expect(result).toEqual({
      success: false,
      fieldErrors: { phone: ["required"], "answers.hasPhotographer": ["invalid"] },
    });
  });

  it("keeps only known answers", () => {
    const result = validateLead({ ...valid, phone: "656 123 4567", answers: { hasPhotographer: "No", unknown: "x" } }, giveaway);
    expect(result.success && result.data.answers).toEqual({ hasPhotographer: "No" });
  });

  it("ignores a broken eventId or utm instead of failing the couple", () => {
    const result = validateLead({ ...valid, eventId: "not-a-uuid", utm_source: "x".repeat(500) }, null);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.eventId).toBeUndefined();
      expect(result.data.utm_source).toBeUndefined();
    }
  });
});
