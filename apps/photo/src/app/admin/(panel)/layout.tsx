import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth/server";
import { logout } from "../login/actions";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
        <nav className="mx-auto flex max-w-3xl items-center gap-1 px-4">
          <Link href="/admin/leads" className="flex min-h-12 items-center px-2 font-medium">
            Leads
          </Link>
          <Link href="/admin/paquetes" className="flex min-h-12 items-center px-2 font-medium">
            Paquetes
          </Link>
          <Link href="/admin/galerias" className="flex min-h-12 items-center px-2 font-medium">
            Galerías
          </Link>
          <form action={logout} className="ml-auto">
            <button type="submit" className="min-h-12 px-2 text-sm text-neutral-600">
              Salir
            </button>
          </form>
        </nav>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </>
  );
}
