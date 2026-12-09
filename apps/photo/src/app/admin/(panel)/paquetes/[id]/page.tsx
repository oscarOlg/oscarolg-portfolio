import { getDb, getPackage } from "@oscarolg/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { PackageForm } from "./package-form";

export const metadata: Metadata = { title: "Editar paquete" };

export default async function EditPackagePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const pkg = await getPackage(getDb(), id);
  if (!pkg) notFound();
  return (
    <>
      <Link href="/admin/paquetes" className="inline-flex min-h-10 items-center text-sm text-neutral-600">
        ← Paquetes
      </Link>
      <h1 className="mb-4 text-2xl font-semibold">{pkg.nameEs}</h1>
      <PackageForm pkg={pkg} />
    </>
  );
}
