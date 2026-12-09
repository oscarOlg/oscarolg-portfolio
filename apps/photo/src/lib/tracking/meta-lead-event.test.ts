import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildLeadEvent } from "./meta-lead-event";

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

describe("buildLeadEvent", () => {
  const base = {
    eventId: "6f1c2a8e-4b9d-4c3e-9a51-2f0e7d6b1a23",
    eventTime: new Date("2027-01-10T18:00:00Z"),
    eventSourceUrl: "https://www.oscarolgphoto.com/landing/engagement-giveaway",
    contentName: "engagement-giveaway",
    contentCategory: "giveaway",
  };

  it("hashes name and phone, never sends them in plain text", () => {
    const event = buildLeadEvent({ ...base, name: "  Ana María López ", phone: "+52 656 123 4567", ip: "1.2.3.4", userAgent: "UA", fbp: "fb.1.1.1", fbc: "fb.1.2.abc" });
    expect(event.user_data.fn).toEqual([sha("ana")]);
    expect(event.user_data.ln).toEqual([sha("lopez")]);
    expect(event.user_data.ph).toEqual([sha("526561234567")]);
    expect(JSON.stringify(event)).not.toMatch(/Ana|López|lopez|6561234567"/);
    expect(event).toMatchObject({
      event_name: "Lead",
      event_time: 1799604000,
      event_id: base.eventId,
      action_source: "website",
      custom_data: { content_name: "engagement-giveaway", content_category: "giveaway" },
      user_data: { client_ip_address: "1.2.3.4", client_user_agent: "UA", fbp: "fb.1.1.1", fbc: "fb.1.2.abc" },
    });
  });

  it("leaves out what wasn't collected", () => {
    const event = buildLeadEvent({ ...base, name: "Ana", phone: "656 123" });
    expect(event.user_data).toEqual({ fn: [sha("ana")] });
  });
});
