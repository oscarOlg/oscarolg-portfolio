import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin, isAdminConfigured } from "@/lib/auth/server";
import { LoginForm } from "./login-form";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin/leads");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4">
      <h1 className="mb-6 text-2xl font-semibold">Admin</h1>
      {(await isAdminConfigured()) ? <LoginForm /> : <SetupForm />}
    </main>
  );
}
