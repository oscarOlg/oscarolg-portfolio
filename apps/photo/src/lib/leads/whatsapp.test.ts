import { describe, expect, it } from "vitest";
import { DEFAULT_TEMPLATES, buildWhatsAppMessage, buildWhatsAppUrl, formatWeddingDate } from "./whatsapp";

const lead = {
  name: "Ana",
  partnerName: "Luis",
  weddingDate: "2027-10-16",
  venue: "Quinta de prueba",
  message: "Nos conocimos en la prepa.",
  answers: { hasPhotographer: "No" },
};
const fields = [{ id: "hasPhotographer", kind: "select" as const, label: "¿Ya tienen fotógrafo?", required: true }];

describe("formatWeddingDate", () => {
  it("formats days and months in each language", () => {
    expect(formatWeddingDate("2027-10-16", "es")).toBe("16 de octubre de 2027");
    expect(formatWeddingDate("2027-10", "es")).toBe("octubre de 2027");
    expect(formatWeddingDate("2027-10-16", "en")).toBe("October 16, 2027");
  });
});

describe("buildWhatsAppMessage", () => {
  it("builds the full Spanish message from the default template", () => {
    expect(buildWhatsAppMessage(DEFAULT_TEMPLATES.es, lead, "es", fields)).toBe(
      [
        "¡Hola, Oscar! Me gustaría platicar sobre fotos para nuestra boda.",
        "",
        "Nombres: Ana & Luis",
        "Fecha de boda: 16 de octubre de 2027",
        "Lugar: Quinta de prueba",
        "",
        "Nuestra historia:",
        "Nos conocimos en la prepa.",
        "",
        "¿Ya tienen fotógrafo? No",
      ].join("\n"),
    );
  });

  it("labels the contact form's message as priorities, not a story", () => {
    const msg = buildWhatsAppMessage("{details}", { name: "Ana", message: "Fotos naturales", answers: {} }, "es", [], "priorities");
    expect(msg).toBe("Nombres: Ana\n\nLo más importante para nosotros:\nFotos naturales");
  });

  it("fills single placeholders and leaves unknown ones alone", () => {
    const msg = buildWhatsAppMessage("Somos {couple}, boda {weddingDate} {unknown}", { name: "Ana", answers: {} }, "es");
    expect(msg).toBe("Somos Ana, boda  {unknown}");
  });
});

describe("buildWhatsAppUrl", () => {
  it("strips the number and encodes the text", () => {
    expect(buildWhatsAppUrl("+52 (656) 000-0000", "Hola & adiós")).toBe(
      "https://wa.me/526560000000?text=Hola%20%26%20adi%C3%B3s",
    );
  });
});
