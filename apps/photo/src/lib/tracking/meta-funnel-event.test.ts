import { describe, expect, it } from "vitest";
import { buildFunnelEvent } from "./meta-funnel-event";

describe("buildFunnelEvent (bookings back to Meta, ADR 0011)", () => {
  const base = { leadId: "lead-1", eventTime: new Date("2027-01-10T18:00:00Z"), source: "engagement-giveaway", fbp: "fb.1.1.2", fbc: null };

  it("sends a Purchase with the booked value and only Meta's cookie ids", () => {
    const event = buildFunnelEvent({ ...base, name: "Purchase", valueMxn: 10_000 });
    expect(event).toEqual({
      event_name: "Purchase",
      event_time: 1799604000,
      event_id: "lead-1-purchase",
      action_source: "system_generated",
      user_data: { fbp: "fb.1.1.2" },
      custom_data: { content_name: "engagement-giveaway", value: 10_000, currency: "MXN" },
    });
  });

  it("sends a Schedule without a value", () => {
    const event = buildFunnelEvent({ ...base, name: "Schedule", fbc: "fb.1.1.abc" });
    expect(event.event_id).toBe("lead-1-schedule");
    expect(event.custom_data).toEqual({ content_name: "engagement-giveaway" });
    expect(event.user_data).toEqual({ fbp: "fb.1.1.2", fbc: "fb.1.1.abc" });
  });
});
