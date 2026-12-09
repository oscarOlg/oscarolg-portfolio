import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source; Next compiles them.
  transpilePackages: ["@oscarolg/ui", "@oscarolg/db"],
  images: {
    // Cloudinary resizes, not Vercel (ADR 0008). Few sizes = few Cloudinary transformations.
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
  },
  // Old site URLs (legacy/) → new pages, permanent (308) so Google moves their ranking over.
  // /landing/engagement-giveaway is NOT here: it keeps the exact same URL (Meta ads).
  async redirects() {
    return [
      { source: "/services", destination: "/bodas", permanent: true },
      { source: "/portfolio", destination: "/portafolio", permanent: true },
      { source: "/portfolio/:path*", destination: "/portafolio", permanent: true },
      { source: "/about", destination: "/sobre-mi", permanent: true },
      { source: "/contact", destination: "/contacto", permanent: true },
      { source: "/private-investment-guide", destination: "/bodas", permanent: true },
      { source: "/studio", destination: "/", permanent: true },
      { source: "/studio/:path*", destination: "/", permanent: true },
      { source: "/es", destination: "/", permanent: true },
    ];
  },
  async headers() {
    // The admin must never appear in search results, even if a link leaks.
    return [{ source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

export default withNextIntl(nextConfig);
