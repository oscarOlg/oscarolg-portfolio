import { describe, expect, it } from "vitest";
import { isPlausiblePhone, normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["656 123 4567", "+526561234567"], // Juárez
    ["(915) 555-0100", "+19155550100"], // El Paso
    ["575-555-0100", "+15755550100"], // Las Cruces
    ["+52 1 656 123 4567", "+526561234567"], // old Mexican mobile format
    ["+52 656 123 4567", "+526561234567"],
    ["52 656 123 4567", "+526561234567"],
    ["1 915 555 0100", "+19155550100"],
    ["0052 656 123 4567", "+526561234567"],
    ["+34 612 345 678", "+34612345678"], // anywhere else, when they give the country
  ])("%s → %s", (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected);
  });

  it("returns null when the country can't be told", () => {
    expect(normalizePhone("123 4567")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
});

describe("isPlausiblePhone", () => {
  it("accepts 7–15 digits in any format", () => {
    expect(isPlausiblePhone("656-123-4567")).toBe(true);
    expect(isPlausiblePhone("123")).toBe(false);
    expect(isPlausiblePhone("1234567890123456")).toBe(false);
  });
});
