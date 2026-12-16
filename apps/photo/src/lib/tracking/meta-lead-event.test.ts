import { describe, expect, it } from "vitest";
import { buildLeadEvent } from "./meta-lead-event";

describe("buildLeadEvent", () => {
  const base = {
    eventId: "6f1c2a8e-4b9d-4c3e-9a51-2f0e7d6b1a23",
    eventTime: new Date("2027-01-10T18:00:00Z"),
    eventSourceUrl: "https://www.oscarolgphoto.com/landing/engagement-giveaway",
    contentName: "engagement-giveaway",
    contentCategory: "giveaway",
  };

  it("sends only cookies, IP and user agent: no name or phone (ADR 0011)", () => {
    const event = buildLeadEvent({ ...base, ip: "1.2.3.4", userAgent: "UA", fbp: "fb.1.1.1", fbc: "fb.1.2.abc" });
    expect(event.user_data).toEqual({ client_ip_address: "1.2.3.4", client_user_agent: "UA", fbp: "fb.1.1.1", fbc: "fb.1.2.abc" });
    expect(event).toMatchObject({
      event_name: "Lead",
      event_time: 1799604000,
      event_id: base.eventId,
      action_source: "website",
      custom_data: { content_name: "engagement-giveaway", content_category: "giveaway" },
    });
  });

  it("leaves out what wasn't collected", () => {
    expect(buildLeadEvent(base).user_data).toEqual({});
  });
});
