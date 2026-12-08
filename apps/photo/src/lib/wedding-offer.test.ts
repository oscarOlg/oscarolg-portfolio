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
    expect(formatMxn(10000, "es")).toBe("$10,000");
    expect(formatMxn(10000, "en")).toMatch(/10,000/);
  });
});
