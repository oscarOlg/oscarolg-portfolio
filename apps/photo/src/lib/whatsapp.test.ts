import { describe, expect, it } from "vitest";
import { fillTemplate, formatWeddingDate, whatsappUrl } from "./whatsapp";

describe("fillTemplate", () => {
  const template = "Hola Oscar.\n\nNombre: {name}\nPareja: {partnerName}\nRespuesta: {answers.budget}\n\nHistoria:\n{message}";

  it("fills values, including answers.<id> keys", () => {
    const text = fillTemplate(template, { name: "Ana", partnerName: "Luis", "answers.budget": "Aún no", message: "Nos conocimos…" });
    expect(text).toBe("Hola Oscar.\n\nNombre: Ana\nPareja: Luis\nRespuesta: Aún no\n\nHistoria:\nNos conocimos…");
  });

  it("drops lines whose values are empty", () => {
    const text = fillTemplate(template, { name: "Ana", message: "Hola" });
    expect(text).toBe("Hola Oscar.\n\nNombre: Ana\n\nHistoria:\nHola");
  });
});

describe("whatsappUrl", () => {
  it("encodes the message", () => {
    expect(whatsappUrl("¡Hola & adiós!", "+52 656 000 0000")).toBe(
      "https://wa.me/526560000000?text=%C2%A1Hola%20%26%20adi%C3%B3s!",
    );
  });
});

describe("formatWeddingDate", () => {
  it("formats month and full dates per locale", () => {
    expect(formatWeddingDate("2027-06", "es")).toBe("junio de 2027");
    expect(formatWeddingDate("2027-06-12", "en")).toBe("June 12, 2027");
    expect(formatWeddingDate("pronto", "es")).toBe("pronto");
    expect(formatWeddingDate(undefined, "es")).toBeUndefined();
  });
});
