// @vitest-environment node
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { signImageUpload, signParams } = await import("./cloudinary");

describe("signParams", () => {
  it("matches the example in Cloudinary's documentation", () => {
    // https://cloudinary.com/documentation/authentication_signatures
    const params = { eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 };
    expect(signParams(params, "abcd")).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });

  it("ignores file, api_key, cloud_name and resource_type", () => {
    expect(signParams({ timestamp: 1, api_key: "k", file: "x", cloud_name: "c", resource_type: "image" }, "s")).toBe(
      createHash("sha1").update("timestamp=1s").digest("hex"),
    );
  });
});

describe("signImageUpload", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("signs public_id, folder, overwrite and timestamp; never exposes the secret", () => {
    vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "demo-cloud");
    vi.stubEnv("CLOUDINARY_API_KEY", "123");
    vi.stubEnv("CLOUDINARY_API_SECRET", "top-secret");
    const signed = signImageUpload("wedding/ana-luis/0123", 1_700_000_000_000);
    expect(signed.url).toBe("https://api.cloudinary.com/v1_1/demo-cloud/image/upload");
    expect(signed.fields).toEqual({
      public_id: "wedding/ana-luis/0123",
      asset_folder: "wedding/ana-luis",
      overwrite: "true",
      timestamp: "1700000000",
      api_key: "123",
      signature: signParams(
        { public_id: "wedding/ana-luis/0123", asset_folder: "wedding/ana-luis", overwrite: "true", timestamp: 1700000000 },
        "top-secret",
      ),
    });
    expect(JSON.stringify(signed)).not.toContain("top-secret");
  });

  it("fails clearly when Cloudinary isn't configured", () => {
    vi.stubEnv("CLOUDINARY_API_SECRET", "");
    expect(() => signImageUpload("wedding/x/1")).toThrow(/CLOUDINARY_API_SECRET/);
  });
});
