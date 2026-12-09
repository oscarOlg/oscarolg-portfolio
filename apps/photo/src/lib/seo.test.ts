import { describe, expect, it } from "vitest";
import { alternatesFor } from "./seo";

describe("alternatesFor", () => {
  it("gives Spanish at the root, English under /en, and x-default → Spanish", () => {
    expect(alternatesFor("/contacto", "en")).toEqual({
      canonical: "/en/contact",
      languages: { es: "/contacto", en: "/en/contact", "x-default": "/contacto" },
    });
    expect(alternatesFor({ pathname: "/landing/[slug]", params: { slug: "engagement-giveaway" } }, "es")?.canonical).toBe(
      "/landing/engagement-giveaway",
    );
  });
});
