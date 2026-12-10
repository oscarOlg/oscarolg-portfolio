import { describe, expect, it } from "vitest";
import notice from "@/content/privacy-notice.json";
import { fillNotice, getPrivacyNotice } from "./privacy-notice";

describe("privacy notice", () => {
  it("has the same sections in Spanish and English", () => {
    expect(getPrivacyNotice("es").sections).toHaveLength(getPrivacyNotice("en").sections.length);
  });

  it("marks missing name and email as placeholders instead of inventing them", () => {
    const parts = fillNotice("{name} · {email}.", "es");
    if (!notice.responsibleName) expect(parts[0]).toEqual({ placeholder: "[NOMBRE COMPLETO]" });
    if (!notice.privacyEmail) expect(parts[2]).toEqual({ placeholder: "[CORREO DE PRIVACIDAD]" });
    expect(parts[1]).toEqual({ text: " · " });
  });

  it("uses only the {name} and {email} tokens", () => {
    for (const locale of ["es", "en"] as const) {
      const { intro, sections } = getPrivacyNotice(locale);
      const text = [intro, ...sections.flatMap((s) => [...(s.paragraphs ?? []), ...(s.list ?? [])])].join(" ");
      expect(text.match(/\{[^}]*\}/g)?.every((t) => t === "{name}" || t === "{email}")).toBe(true);
    }
  });
});
