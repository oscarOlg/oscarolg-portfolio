import { describe, expect, it } from "vitest";
import notice from "@/content/privacy-notice.json";
import { fillNotice, getPrivacyNotice } from "./privacy-notice";

describe("privacy notice", () => {
  it("has the same sections in Spanish and English", () => {
    expect(getPrivacyNotice("es").sections).toHaveLength(getPrivacyNotice("en").sections.length);
  });

  it("marks a missing name as a placeholder and turns [[text]] into a WhatsApp link", () => {
    const parts = fillNotice("{name}. Contacto: [[el WhatsApp de este sitio]].", "es", null);
    expect(parts[0]).toEqual({ placeholder: "[NOMBRE COMPLETO]" });
    expect(fillNotice("{name}", "en")[0]).toEqual({ text: notice.responsibleName });
    expect(parts[2]).toEqual({ whatsapp: "el WhatsApp de este sitio" });
    expect(parts[3]).toEqual({ text: "." });
  });

  it("has a WhatsApp contact in both languages and no leftover email tokens", () => {
    for (const locale of ["es", "en"] as const) {
      const { intro, sections } = getPrivacyNotice(locale);
      const text = [intro, ...sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.list ?? [])])].join(" ");
      expect(text).toContain("[[");
      expect(text.match(/\{[^}]*\}/g)?.every((t) => t === "{name}")).toBe(true);
    }
  });
});
