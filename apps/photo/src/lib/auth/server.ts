import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "./session-token";

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value, process.env.AUTH_SECRET);
}

/**
 * Call at the top of every admin page and admin Server Action. `middleware.ts` also checks, but
 * Server Actions can be called directly, so each one must check for itself.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Both admin variables are set in the environment (otherwise /admin/login shows the setup helper). */
export async function isAdminConfigured(): Promise<boolean> {
  return Boolean(process.env.ADMIN_PASSWORD_HASH && process.env.AUTH_SECRET);
}
