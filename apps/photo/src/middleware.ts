// Request middleware. Only one is allowed, so it does two jobs:
// 1. /admin: first auth gate (session 3). Pages and Server Actions still call `requireAdmin()`.
// 2. Everything else public: next-intl locale routing (Spanish at the root, English under /en).
import createIntlMiddleware from "next-intl/middleware";
import { type NextRequest, NextResponse } from "next/server";
import { routing } from "@/i18n/routing";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth/session-token";

const intl = createIntlMiddleware(routing);

// Kept as `middleware.ts` (edge runtime) rather than Next 16's `proxy.ts` (Node runtime): on
// Cloudflare Workers (ADR 0007) the OpenNext adapter only fully supports edge middleware. With the
// Node proxy, any request carrying a cookie crashed in the adapter. Everything used here is Web-standard.
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // One canonical host: oscarolgphoto.com → www.oscarolgphoto.com (both point at the site on Cloudflare).
  if (request.headers.get("host") === "oscarolgphoto.com") {
    const url = request.nextUrl.clone();
    url.host = "www.oscarolgphoto.com";
    url.port = "";
    url.protocol = "https:";
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") return NextResponse.next();
    const ok = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, process.env.AUTH_SECRET);
    if (ok) return NextResponse.next();
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return intl(request);
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
