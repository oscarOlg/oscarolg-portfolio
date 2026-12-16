import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Database mocked: each test says whether a campaign row exists and whether it's on.
const db = vi.hoisted(() => ({ row: null as Record<string, unknown> | null, fail: false }));
vi.mock("@oscarolg/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@oscarolg/db")>();
  return {
    ...actual,
    getDb: () => ({}),
    getCampaignRow: async () => {
      if (db.fail) throw new Error("connection refused");
      return db.row;
    },
  };
});

import { CampaignReadError, FIXTURES, campaignIsOpen, getCampaign, getCampaignPage, resolveCampaign } from "./campaigns";

const giveaway = FIXTURES.find((f) => f.slug === "engagement-giveaway")!;
const row = (active: boolean, endsAt: Date | null = null) => ({ ...giveaway, id: "00000000-0000-0000-0000-000000000001", active, startsAt: null, endsAt, adSpendMxn: null, createdAt: new Date(), updatedAt: new Date() });

describe("campaign landing pages never 404 (ads link to them)", () => {
  beforeEach(() => {
    db.row = null;
    db.fail = false;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows an open campaign", async () => {
    db.row = row(true);
    const page = await getCampaignPage("engagement-giveaway", "es");
    expect(page).toMatchObject({ open: true, campaign: { slug: "engagement-giveaway" } });
  });

  it("keeps a switched-off campaign as a 'closed' page instead of a 404", async () => {
    db.row = row(false);
    const page = await getCampaignPage("engagement-giveaway", "es");
    expect(page).toMatchObject({ open: false, campaign: { slug: "engagement-giveaway" } });
    // Other pages (home, locations) still hide it.
    expect(await getCampaign("engagement-giveaway", "es")).toBeNull();
  });

  it("closes a campaign past its end date, even if it's still switched on", async () => {
    db.row = row(true, new Date(Date.now() - 60_000));
    expect(await getCampaignPage("engagement-giveaway", "es")).toMatchObject({ open: false });
    expect(await getCampaign("engagement-giveaway", "es")).toBeNull();
  });

  it("respects start and end dates", () => {
    const now = new Date("2027-02-01T12:00:00Z");
    expect(campaignIsOpen({ active: true, startsAt: "2027-02-02T00:00:00Z", endsAt: null }, now)).toBe(false);
    expect(campaignIsOpen({ active: true, startsAt: "2027-01-01T00:00:00Z", endsAt: "2027-03-01T00:00:00Z" }, now)).toBe(true);
    expect(campaignIsOpen({ active: false, startsAt: null, endsAt: null }, now)).toBe(false);
  });

  it("doesn't rebuild the landing page from a fixture when the database fails", async () => {
    // Throwing keeps the cached page (with the real on/off state) instead of reviving a switched-off campaign.
    db.fail = true;
    await expect(getCampaignPage("engagement-giveaway", "en")).rejects.toThrow(CampaignReadError);
    // The lead action still works from the fixture, so no couple gets an error.
    expect(await resolveCampaign("engagement-giveaway", "en")).not.toBeNull();
  });

  it("404s only for a slug that never existed", async () => {
    expect(await getCampaignPage("does-not-exist", "es")).toBeNull();
  });
});
