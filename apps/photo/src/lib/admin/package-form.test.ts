import { describe, expect, it } from "vitest";
import { parsePackageForm, parsePrice } from "./package-form";

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

describe("parsePrice", () => {
  it.each([
    ["12900", 12900],
    ["12,900", 12900],
    ["$12,900 MXN", 12900],
    ["", null],
    ["  ", null],
    ["doce mil", "invalid"],
    ["12.5", "invalid"],
  ])("%s → %s", (input, expected) => expect(parsePrice(input)).toBe(expected));
});

describe("parsePackageForm", () => {
  it("reads a collection: features one per line, checkboxes, optional English", () => {
    const result = parsePackageForm(
      form({
        slug: "clasica",
        nameEs: "Clásica",
        nameEn: "",
        taglineEs: "La más completa",
        hours: "8",
        priceMxn: "1,000",
        featuresEs: "Ceremonia\n\n  Recepción  \n",
        highlighted: "on",
        visible: "on",
      }),
      "collection",
    );
    expect(result).toEqual({
      ok: true,
      changes: {
        slug: "clasica",
        nameEs: "Clásica",
        nameEn: null,
        priceMxn: 1000,
        visible: true,
        taglineEs: "La más completa",
        taglineEn: null,
        hours: 8,
        highlighted: true,
        engagementIncluded: false,
        featuresEs: ["Ceremonia", "Recepción"],
        featuresEn: [],
      },
    });
  });

  it("reads an extra with no price (shown as 'a consultar')", () => {
    const result = parsePackageForm(form({ slug: "hora-extra", nameEs: "Hora extra", noteEs: "Nota", priceMxn: "" }), "extra");
    expect(result).toEqual({
      ok: true,
      changes: { slug: "hora-extra", nameEs: "Hora extra", nameEn: null, priceMxn: null, visible: false, noteEs: "Nota", noteEn: null },
    });
  });

  it("explains mistakes in Spanish", () => {
    const result = parsePackageForm(form({ slug: "Clásica Nueva", nameEs: "", hours: "30", priceMxn: "doce mil" }), "collection");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["hours", "nameEs", "priceMxn", "slug"]);
  });
});
