import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { FIXTURES, getCampaign, getCampaignPage } from "./campaigns";

const giveaway = FIXTURES.find((f) => f.slug === "engagement-giveaway")!;
const row = (active: boolean) => ({ ...giveaway, id: "00000000-0000-0000-0000-000000000001", active, startsAt: null, endsAt: null, adSpendMxn: null, createdAt: new Date(), updatedAt: new Date() });

describe("campaign landing pages never 404 (ads link to them)", () => {
  beforeEach(() => {
    db.row = null;
    db.fail = false;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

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

  it("still finds the giveaway when the database is down (fixture fallback)", async () => {
    db.fail = true;
    expect(await getCampaignPage("engagement-giveaway", "en")).not.toBeNull();
  });

  it("404s only for a slug that never existed", async () => {
    expect(await getCampaignPage("does-not-exist", "es")).toBeNull();
  });
});
