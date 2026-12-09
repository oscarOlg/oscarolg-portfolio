"use server";
import { countRateLimitHitsSince, getDb, recordRateLimitHit } from "@oscarolg/db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken } from "@/lib/auth/session-token";
import { clientIp, hashIp } from "@/lib/server/request";

export type LoginState = { error: "wrong_password" | "too_many_attempts" | "not_configured" } | null;

const MAX_FAILED = 5;
const WINDOW_MS = 15 * 60 * 1000;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const stored = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.AUTH_SECRET;
  if (!stored || !secret) return { error: "not_configured" };

  const ip = await clientIp();
  const key = `login:${ip ? hashIp(ip) : "unknown"}`;
  try {
    if ((await countRateLimitHitsSince(getDb(), key, new Date(Date.now() - WINDOW_MS))) >= MAX_FAILED) {
      return { error: "too_many_attempts" };
    }
  } catch {
    // Database unavailable: login still works; the slow hash still makes each guess cost something.
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !(await verifyPassword(password, stored))) {
    try {
      await recordRateLimitHit(getDb(), key);
    } catch {
      // see above
    }
    return { error: "wrong_password" };
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(secret), {
    httpOnly: true, // JavaScript in the page can't read it
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // not sent with cross-site POSTs
    path: "/admin",
    maxAge: SESSION_TTL_SECONDS,
  });
  redirect("/admin/leads");
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  jar.delete({ name: SESSION_COOKIE, path: "/admin" });
  redirect("/admin/login");
}
