import { render } from "@testing-library/react";
import Image from "next/image";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import cloudinaryLoader from "./cloudinary-loader";

describe("cloudinaryLoader", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME", "demo"));
  afterEach(() => vi.unstubAllEnvs());

  it("builds a Cloudinary URL with auto format and quality", () => {
    expect(cloudinaryLoader({ src: "wedding/ana-luis/001", width: 828 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_828/wedding/ana-luis/001",
    );
  });

  it("uses an explicit quality, and treats Next's default 75 as auto", () => {
    expect(cloudinaryLoader({ src: "a", width: 640, quality: 60 })).toContain("q_60,");
    expect(cloudinaryLoader({ src: "a", width: 640, quality: 75 })).toContain("q_auto,");
  });

  it("passes legacy Sanity URLs through with Sanity resize params", () => {
    expect(cloudinaryLoader({ src: "https://cdn.sanity.io/images/x/y/a-10x10.jpg", width: 640 })).toBe(
      "https://cdn.sanity.io/images/x/y/a-10x10.jpg?w=640&q=75&auto=format&fit=max",
    );
  });

  it("renders q_auto URLs through next/image when the component doesn't set quality", () => {
    // Next calls the loader with quality undefined for src/srcSet, and (in dev) once with 75 to
    // validate the loader. Both must end up as q_auto.
    const { container } = render(
      <Image loader={cloudinaryLoader} src="a" alt="" width={100} height={100} sizes="100px" />,
    );
    const img = container.querySelector("img")!;
    const urls = [img.getAttribute("src"), ...(img.getAttribute("srcset") ?? "").split(", ")];
    expect(urls.length).toBeGreaterThan(1);
    for (const url of urls) expect(url).toContain("f_auto,q_auto,");
  });
});
