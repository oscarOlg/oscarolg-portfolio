import { afterEach, describe, expect, it, vi } from "vitest";
import { whatsappHref, whatsappMessage } from "./whatsapp-cta";

describe("whatsapp CTA", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("fills the collection name and keeps the blanks for date and venue", () => {
    const text = whatsappMessage("collection", "es", { collection: "Clásica" });
    expect(text).toContain("la colección Clásica");
    expect(text).toContain("Fecha: __");
  });

  it("builds a wa.me link with the encoded message", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "+52 656 000 0000");
    const href = whatsappHref("portfolio", "en");
    expect(href.startsWith("https://wa.me/526560000000?text=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("I saw your portfolio");
  });
});
