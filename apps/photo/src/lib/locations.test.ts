import { describe, expect, it } from "vitest";
import { favouritesMessage, getLocationCategories } from "./locations";

describe("locations", () => {
  it("loads Oscar's list with unique slugs, a Maps link each, and Samalayuca last", async () => {
    const cats = await getLocationCategories("es");
    const all = cats.flatMap((c) => c.locations);
    expect(all.length).toBeGreaterThanOrEqual(20);
    expect(new Set(all.map((l) => l.slug)).size).toBe(all.length);
    for (const l of all) expect(l.mapsUrl).toMatch(/^https:\/\/(maps\.app\.goo\.gl|www\.google\.com\/maps)\//);
    expect(cats.at(-1)?.locations.at(-1)?.slug).toBe("dunas-de-samalayuca");
  });

  it("uses English text when it exists and keeps place names", async () => {
    const [nature] = await getLocationCategories("en");
    expect(nature?.name).toBe("Nature and green spaces");
    expect(nature?.locations[0]?.name).toBe("Parque Central");
  });

  it("builds the favourites message", () => {
    expect(favouritesMessage("Nos gustan:", ["A", "B"])).toBe("Nos gustan:\n• A\n• B");
  });
});
