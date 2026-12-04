import { describe, expect, it } from "vitest";
import { formatMxn, getWeddingOffer } from "./wedding-offer";

describe("wedding offer", () => {
  it("never ships real prices in the repo fixture", async () => {
    const offer = await getWeddingOffer("es");
    for (const item of [...offer.collections, ...offer.extras]) expect(item.priceMxn).toBeNull();
  });

  it("has exactly one highlighted collection", async () => {
    const offer = await getWeddingOffer("en");
    expect(offer.collections.filter((c) => c.highlighted)).toHaveLength(1);
  });

  it("formats pesos without decimals", () => {
    expect(formatMxn(12900, "es")).toBe("$12,900");
    expect(formatMxn(12900, "en")).toMatch(/12,900/);
  });
});
