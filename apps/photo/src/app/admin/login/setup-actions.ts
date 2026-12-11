"use server";
// First-run helper (no terminal needed, works from an iPad). While the admin isn't configured,
// /admin/login turns the chosen password into ADMIN_PASSWORD_HASH and makes random secrets to paste
// into Cloudflare. Nothing is stored. Once both variables exist, this action refuses to run.
import { randomBytes } from "node:crypto";
import { hashPassword } from "@/lib/auth/password";
import { isAdminConfigured } from "@/lib/auth/server";

export type SetupState =
  | { error: "too_short" | "mismatch" | "already_configured" }
  | { values: { name: string; value: string }[] }
  | null;

export async function generateSetupValues(_prev: SetupState, formData: FormData): Promise<SetupState> {
  if (await isAdminConfigured()) return { error: "already_configured" };
  const password = formData.get("password");
  const confirm = formData.get("confirm");
  if (typeof password !== "string" || password.trim().length < 12) return { error: "too_short" };
  if (password !== confirm) return { error: "mismatch" };

  const values = [{ name: "ADMIN_PASSWORD_HASH", value: await hashPassword(password.trim()) }];
  if (!process.env.AUTH_SECRET) values.push({ name: "AUTH_SECRET", value: randomBytes(32).toString("hex") });
  if (!process.env.LEAD_IP_SALT) values.push({ name: "LEAD_IP_SALT", value: randomBytes(32).toString("hex") });
  return { values };
}
