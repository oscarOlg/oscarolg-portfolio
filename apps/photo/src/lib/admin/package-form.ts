// Turns the packages editor form into DB changes. Pure (no server code), so it's easy to test.
import type { PackageChanges, PackageKind } from "@oscarolg/db";

export type PackageFormErrors = Partial<Record<"slug" | "nameEs" | "hours" | "priceMxn", string>>;
export type PackageFormResult = { ok: true; changes: PackageChanges } | { ok: false; errors: PackageFormErrors };

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
};
const optional = (fd: FormData, key: string) => text(fd, key) || null;
const lines = (fd: FormData, key: string) =>
  text(fd, key)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** "10,000", "$10,000 MXN", "10000" → 10000. Empty → null ("Inversión a consultar"). */
export function parsePrice(value: string): number | null | "invalid" {
  if (!value.trim()) return null;
  const cleaned = value.replace(/mxn|\$|,|\s/gi, "");
  if (!/^\d{1,7}$/.test(cleaned)) return "invalid";
  return Number(cleaned);
}

export function parsePackageForm(fd: FormData, kind: PackageKind): PackageFormResult {
  const errors: PackageFormErrors = {};

  const slug = text(fd, "slug");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.slug = "Solo minúsculas, números y guiones (ej. clasica).";
  const nameEs = text(fd, "nameEs");
  if (!nameEs) errors.nameEs = "El nombre en español es obligatorio.";

  const price = parsePrice(text(fd, "priceMxn"));
  if (price === "invalid") errors.priceMxn = "Escribe solo el número, por ejemplo 10000 o 10,000.";

  let hours: number | null = null;
  if (kind === "collection") {
    const raw = text(fd, "hours");
    if (raw) {
      hours = Number(raw);
      if (!Number.isInteger(hours) || hours < 1 || hours > 24) errors.hours = "Horas entre 1 y 24.";
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };

  const common: PackageChanges = {
    slug,
    nameEs,
    nameEn: optional(fd, "nameEn"),
    priceMxn: price === "invalid" ? null : price,
    visible: fd.get("visible") === "on",
  };
  if (kind === "extra") {
    return { ok: true, changes: { ...common, noteEs: optional(fd, "noteEs"), noteEn: optional(fd, "noteEn") } };
  }
  return {
    ok: true,
    changes: {
      ...common,
      taglineEs: optional(fd, "taglineEs"),
      taglineEn: optional(fd, "taglineEn"),
      hours,
      highlighted: fd.get("highlighted") === "on",
      engagementIncluded: fd.get("engagementIncluded") === "on",
      featuresEs: lines(fd, "featuresEs"),
      featuresEn: lines(fd, "featuresEn"),
    },
  };
}
