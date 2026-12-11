import { afterEach, describe, expect, it, vi } from "vitest";
import { sendMetaLeadEvent } from "./meta-capi";

vi.mock("server-only", () => ({}));

describe("sendMetaLeadEvent", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the access token in the body, never in the URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_FB_PIXEL_ID", "123");
    vi.stubEnv("META_CAPI_ACCESS_TOKEN", "secret-token");
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await sendMetaLeadEvent({ eventId: "e1", eventTime: new Date(), eventSourceUrl: "https://x", contentName: "c", contentCategory: "giveaway" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).not.toContain("secret-token");
    expect(url).not.toContain("?");
    expect(JSON.parse(init.body as string).access_token).toBe("secret-token");
  });

  it("does nothing without a token", async () => {
    vi.stubEnv("NEXT_PUBLIC_FB_PIXEL_ID", "123");
    vi.stubEnv("META_CAPI_ACCESS_TOKEN", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await sendMetaLeadEvent({ eventId: "e1", eventTime: new Date(), eventSourceUrl: "https://x", contentName: "c", contentCategory: "giveaway" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
