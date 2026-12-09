import { describe, expect, it } from "vitest";
import { fitWithin } from "./resize";
import { isSlug, photoIdFromFileName, slugify } from "./slug";

describe("slugify", () => {
  it.each([
    ["Ana & Luis", "ana-luis"],
    ["Boda en Ciudad Juárez", "boda-en-ciudad-juarez"],
    ["  XV años — Sofía!  ", "xv-anos-sofia"],
  ])("%s → %s", (input, expected) => {
    expect(slugify(input)).toBe(expected);
    expect(isSlug(expected)).toBe(true);
  });
  it("names photos after the file", () => {
    expect(photoIdFromFileName("IMG_0123 (1).JPG")).toBe("img-0123-1");
    expect(photoIdFromFileName("AnaLuis-045.jpeg")).toBe("analuis-045");
  });
});

describe("fitWithin", () => {
  it("shrinks the long edge to 2560 and keeps proportions", () => {
    expect(fitWithin(6240, 4160)).toEqual({ width: 2560, height: 1707 });
    expect(fitWithin(4160, 6240)).toEqual({ width: 1707, height: 2560 });
  });
  it("never enlarges", () => {
    expect(fitWithin(2048, 1365)).toEqual({ width: 2048, height: 1365 });
  });
});
