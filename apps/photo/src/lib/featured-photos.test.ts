import { afterEach, describe, expect, it, vi } from "vitest";
import home from "@/content/home.json";
import { getSlotPhotos } from "./featured-photos";

describe("getSlotPhotos", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falls back to the home fixtures when there's no database", async () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(await getSlotPhotos("home-gallery")).toEqual(home.gallery);
    expect(await getSlotPhotos("home-hero-mobile")).toEqual([home.hero.mobile]);
  });
});
